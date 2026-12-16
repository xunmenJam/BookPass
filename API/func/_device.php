<?php

admin_route('/admin/device_list', 'device_list');
admin_route('/admin/device_add', 'device_add');
admin_route('/admin/device_edit', 'device_edit');
admin_route('/admin/device_del', 'device_del');
admin_route('/admin/device_config_get', 'device_config_get');
admin_route('/admin/device_config_save', 'device_config_save');

const DEVICE_TYPE_LIST = ['PHONE', 'PDA', 'ANDROID_PC', 'TABLET'];

route('/system/config', 'device_system_config');

const DEVICE_VALIDATE_ADD_CONFIG = [
    'device_sn'    => ['type' => 'str', 'required' => true,  'name' => '设备SN'],
    'device_name'  => ['type' => 'str', 'required' => true,  'name' => '设备名称'],
    'device_type'  => ['type' => 'str', 'required' => true,  'name' => '设备类型'],
    'serial_number'=> ['type' => 'str', 'required' => false, 'name' => '产品序列号', 'default' => ''],
    'os_version'   => ['type' => 'str', 'required' => false, 'name' => '系统版本', 'default' => ''],
    'status'       => ['type' => 'int', 'required' => false, 'name' => '状态', 'default' => 1],
    'bound_areas'  => ['type' => 'str', 'required' => false, 'name' => '绑定区域（逗号分隔，空=全部）', 'default' => ''],
];

const DEVICE_VALIDATE_EDIT_CONFIG = [
    'device_sn'    => ['type' => 'str', 'required' => false, 'name' => '设备SN'],
    'device_name'  => ['type' => 'str', 'required' => false, 'name' => '设备名称'],
    'device_type'  => ['type' => 'str', 'required' => false, 'name' => '设备类型'],
    'serial_number'=> ['type' => 'str', 'required' => false, 'name' => '产品序列号', 'default' => ''],
    'os_version'   => ['type' => 'str', 'required' => false, 'name' => '系统版本', 'default' => ''],
    'status'       => ['type' => 'int', 'required' => false, 'name' => '状态', 'default' => 1],
    'bound_areas'  => ['type' => 'str', 'required' => false, 'name' => '绑定区域', 'default' => ''],
];

function _device_row($item) {
    $row = $item instanceof ArrayObject ? $item->getArrayCopy() : (array)$item;
    foreach (['device_sn', 'device_name', 'device_type', 'serial_number', 'os_version', 'bound_areas'] as $k) {
        $row[$k] = isset($row[$k]) && $row[$k] !== '' ? i($k . '.html_d', $row) : '';
    }
    foreach (['id', 'status', 'last_heartbeat', 'created_ts'] as $k) {
        $row[$k] = (int)$row[$k];
    }
    unset($row['device_config']);
    return $row;
}

function device_list($ret) {
    $page = i('post.page');
    $current = isset($page['current']) ? (int)$page['current'] : 1;
    $pageSize = isset($page['pageSize']) ? (int)$page['pageSize'] : 30;
    if ($pageSize <= 0) $pageSize = 30;

    $db = table('devices');
    $filter = i('post.filter.*');
    $sql = _parse_table_filter($filter);
    if ($sql['where']) $db = $db->where($sql['where']);
    if ($sql['order']) $db = $db->order($sql['order']);
    else $db = $db->order('id DESC');

    $result = $db->page($current, $pageSize);
    $ret['list'] = array_map('_device_row', (array)$result['data']);
    $ret['page'] = ['pageSize' => $pageSize, 'total' => $result['total']];
    _success($ret);
}

function device_add($ret) {
    $data = _validate_data('device', DEVICE_VALIDATE_ADD_CONFIG, false);
    if (is_string($data)) _err($data);

    if (!in_array($data['device_type'], DEVICE_TYPE_LIST, true)) _err('无效的设备类型');

    $sn = trim($data['device_sn']);
    if (table('devices')->where(['device_sn' => $sn])->find('id')) _err('设备SN已存在');
    if (($data['serial_number'] ?? '') !== '' && table('devices')->where("serial_number='" . addslashes($data['serial_number']) . "'")->find('id')) {
        _err('产品序列号已存在');
    }

    $data['bound_areas'] = trim((string)($data['bound_areas'] ?? ''));

    $data['created_ts'] = time();
    $id = table('devices')->insert($data);
    if (!$id) _err('设备添加失败');

    new_event([
        'event_name' => '设备添加',
        'mode' => 20,
        'description' => "添加设备 {$data['device_name']}（SN:{$data['device_sn']}）",
        '_data' => json_encode(['id' => (int)$id, 'device_sn' => $sn], JSON_UNESCAPED_UNICODE),
    ]);

    $ret['msg'] = '设备添加成功';
    $ret['data'] = ['id' => (int)$id];
    _success($ret);
}

function device_edit($ret) {
    $id = (int)i('post.device.id.int');
    if (!$id) _err('设备ID不能为空');

    $data = _validate_data('device', DEVICE_VALIDATE_EDIT_CONFIG, true);
    if (is_string($data)) _err($data);

    if (isset($data['device_sn'])) {
        $sn = trim($data['device_sn']);
        if ($sn === '') _err('设备SN不能为空');
        if (table('devices')->where("device_sn='" . addslashes($sn) . "' AND id<>{$id}")->find('id')) _err('设备SN已被其他设备占用');
    }
    if (isset($data['device_type']) && !in_array($data['device_type'], DEVICE_TYPE_LIST, true)) _err('无效的设备类型');

    table('devices')->where(['id' => $id])->update($data);

    new_event([
        'event_name' => '设备编辑',
        'mode' => 20,
        'description' => "编辑设备 #{$id}",
        '_data' => json_encode(['id' => $id], JSON_UNESCAPED_UNICODE),
    ]);

    $ret['msg'] = '设备信息更新成功';
    _success($ret);
}

function device_del($ret) {
    $id = (int)i('post.device.id.int');
    if (!$id) _err('参数错误');
    if (!table('devices')->where(['id' => $id])->find('id')) _err('设备不存在');

    table('devices')->where(['id' => $id])->delete();
    new_event([
        'event_name' => '设备删除',
        'mode' => 20,
        'description' => "删除设备 #{$id}",
        '_data' => json_encode(['id' => $id], JSON_UNESCAPED_UNICODE),
    ]);
    $ret['msg'] = '设备删除成功';
    _success($ret);
}

function device_config_get($ret) {
    $deviceId = (int)i('post.device_id.int');
    if (!$deviceId) _err('设备ID不能为空');

    $merged = [];
    foreach (get_system_config() as $item) {
        $item = $item instanceof ArrayObject ? $item->getArrayCopy() : (array)$item;
        $merged[$item['vkey']] = $item['vconfig'];
    }

    $device = table('devices')->where(['id' => $deviceId])->find();
    if ($device && !empty($device['device_config'])) {
        $cfg = json_decode((string)$device['device_config'], true);
        if (is_array($cfg)) $merged = array_merge($merged, $cfg);
    }

    $ret['data'] = $merged;
    _success($ret);
}

function device_config_save($ret) {
    $deviceId = (int)i('post.device_id.int');
    if (!$deviceId) _err('设备ID不能为空');
    if (!table('devices')->where(['id' => $deviceId])->find('id')) _err('设备不存在');

    $config = i('post.config.*');
    if (empty($config)) _err('配置数据不能为空');

    table('devices')->where(['id' => $deviceId])->update([
        'device_config' => json_encode((array)$config, JSON_UNESCAPED_UNICODE),
    ]);
    $ret['msg'] = '设备配置保存成功';
    _success($ret);
}

function device_system_config($ret) {
    $out = [];
    foreach (get_system_config() as $item) {
        $item = $item instanceof ArrayObject ? $item->getArrayCopy() : (array)$item;
        $out[$item['vkey']] = $item['vconfig'];
    }
    $ret['data'] = $out;
    _success($ret);
}
