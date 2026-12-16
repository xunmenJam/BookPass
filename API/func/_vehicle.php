<?php

admin_route('/admin/vehicle_pass_list', 'vehicle_pass_list');
admin_route('/admin/vehicle_pass_add', 'vehicle_pass_add');
admin_route('/admin/vehicle_pass_edit', 'vehicle_pass_edit');
admin_route('/admin/vehicle_pass_toggle', 'vehicle_pass_toggle');
admin_route('/admin/vehicle_pass_del', 'vehicle_pass_del');
admin_route('/admin/vehicle_pass_detail', 'vehicle_pass_detail');
admin_route('/admin/vehicle_pass_query', 'vehicle_pass_query');
admin_route('/admin/vehicle_access_log_list', 'vehicle_access_log_list');
admin_route('/admin/vehicle_access_log_add', 'vehicle_access_log_add');

const VEHICLE_TYPE_VISITOR = 1; 
const VEHICLE_TYPE_STAFF   = 2; 

function _vehicle_order_no() {
    for ($i = 0; $i < 5; $i++) {
        $no = 'VP' . date('ymd') . str_pad((string)mt_rand(0, 9999), 4, '0', STR_PAD_LEFT);
        $exists = table('vehicle_release_orders')->where("order_no='$no'")->find('id');
        if (!$exists) return $no;
    }
    _err('单号生成失败，请重试');
}

function _vehicle_row($item) {
    $row = $item instanceof ArrayObject ? $item->getArrayCopy() : (array)$item;
    foreach (['order_no', 'plate_no', 'vehicle_type', 'vehicle_color', 'driver_name', 'driver_phone', 'region_name', 'remark'] as $k) {
        $row[$k] = isset($row[$k]) && $row[$k] !== '' ? i($k . '.html_d', $row) : '';
    }
    foreach (['id', 'order_type', 'visitor_record_id', 'emp_id', 'region_id', 'valid_start_ts', 'valid_end_ts', 'status', 'created_ts'] as $k) {
        $row[$k] = (int)$row[$k];
    }
    $row['companion_pass_ids'] = json_decode((string)($row['companion_pass_ids'] ?? ''), true) ?: [];
    $row['companion_json'] = json_decode((string)($row['companion_json'] ?? ''), true) ?: [];
    $row['companion_count'] = count($row['companion_pass_ids']) + count($row['companion_json']);
    $row += _release_valid($row); 
    return $row;
}

function _vehicle_companion_json_clean($input) {
    $list = [];
    foreach ((array)$input as $p) {
        $p = (array)$p;
        $name = isset($p['name']) ? trim((string)$p['name']) : '';
        if ($name === '') continue;
        $list[] = [
            'name'    => mb_substr($name, 0, 64),
            'phone'   => isset($p['phone']) ? mb_substr(trim((string)$p['phone']), 0, 32) : '',
            'id_card' => isset($p['id_card']) ? mb_substr(trim((string)$p['id_card']), 0, 64) : '',
        ];
    }
    return $list;
}

function _vehicle_companion_pass_clean($input) {
    $ids = [];
    foreach ((array)$input as $v) {
        $v = (int)$v;
        if ($v > 0) $ids[$v] = true;
    }
    if (!$ids) return [];
    $idList = implode(',', array_keys($ids));
    $exist = table('release_orders')->where("id IN ($idList)")->field('id')->select();
    $ok = [];
    foreach ((array)$exist as $r) {
        $r = $r instanceof ArrayObject ? $r->getArrayCopy() : (array)$r;
        $ok[(int)$r['id']] = true;
    }
    return array_values(array_filter(array_keys($ids), function ($id) use ($ok) {
        return isset($ok[$id]);
    }));
}

function _vehicle_create_for_approval(array $rec, array $vehicle, $regionName = '') {
    $plateNo = trim((string)($vehicle['plate_no'] ?? ''));
    if ($plateNo === '') return '';

    if ($regionName === '') {
        $regionName = (string)table('visitor_region')->where('id=' . (int)$rec['region_id'])->find('region_name');
    }
    $start = (int)$rec['resv_visit_ts'] > 0 ? (int)$rec['resv_visit_ts'] : time();
    $end = (int)$rec['resv_depart_ts'] > 0 ? (int)$rec['resv_depart_ts'] : strtotime('today 23:59:59');
    if ($end < $start) $end = $start + 86400;

    $driverName  = trim((string)($vehicle['driver_name'] ?? '')) !== '' ? trim((string)$vehicle['driver_name']) : (string)$rec['visitor_name'];
    $driverPhone = trim((string)($vehicle['driver_phone'] ?? '')) !== '' ? trim((string)$vehicle['driver_phone']) : (string)$rec['visitor_phone'];

    $id = table('vehicle_release_orders')->insert([
        'order_no'          => _vehicle_order_no(),
        'order_type'        => VEHICLE_TYPE_VISITOR,
        'plate_no'          => mb_substr($plateNo, 0, 16),
        'vehicle_type'      => mb_substr(trim((string)($vehicle['vehicle_type'] ?? '')), 0, 32),
        'vehicle_color'     => mb_substr(trim((string)($vehicle['vehicle_color'] ?? '')), 0, 16),
        'visitor_record_id' => (int)$rec['id'],
        'emp_id'            => 0,
        'driver_name'       => $driverName,
        'driver_phone'      => $driverPhone,
        'companion_pass_ids' => '',
        'companion_json'    => '',
        'region_id'         => (int)$rec['region_id'],
        'region_name'       => $regionName,
        'valid_start_ts'    => $start,
        'valid_end_ts'      => $end,
        'status'            => PASS_STATUS_ACTIVE,
        'remark'            => '审批通过自动生成（审批单 ' . (int)$rec['id'] . '）',
        'created_ts'        => time(),
    ]);
    return $id ? (string)table('vehicle_release_orders')->where("id=$id")->find('order_no') : '';
}

function vehicle_pass_list($ret) {
    $page = i('post.page');
    $current = isset($page['current']) ? (int)$page['current'] : 1;
    $pageSize = isset($page['pageSize']) ? (int)$page['pageSize'] : 30;
    if ($pageSize <= 0) $pageSize = 30;

    $db = table('vehicle_release_orders');
    $filter = i('post.filter.*');
    $sql = _parse_table_filter($filter);
    if ($sql['where']) $db = $db->where($sql['where']);
    if ($sql['order']) $db = $db->order($sql['order']);
    else $db = $db->order('id DESC');

    $result = $db->page($current, $pageSize);
    $ret['list'] = array_map('_vehicle_row', (array)$result['data']);
    $ret['page'] = ['pageSize' => $pageSize, 'total' => $result['total']];
    _success($ret);
}

function vehicle_pass_add($ret) {
    $data = _validate_data('vehicle', [
        'order_type'         => ['type' => 'int', 'required' => true,  'name' => '车辆类型'],
        'plate_no'           => ['type' => 'str', 'required' => true,  'name' => '车牌号'],
        'vehicle_type'       => ['type' => 'str', 'required' => false, 'name' => '车型',   'default' => ''],
        'vehicle_color'      => ['type' => 'str', 'required' => false, 'name' => '颜色',   'default' => ''],
        'visitor_record_id'  => ['type' => 'int', 'required' => false, 'name' => '关联审批单', 'default' => 0],
        'emp_id'             => ['type' => 'int', 'required' => false, 'name' => '员工',    'default' => 0],
        'driver_name'        => ['type' => 'str', 'required' => false, 'name' => '驾驶人', 'default' => ''],
        'driver_phone'       => ['type' => 'str', 'required' => false, 'name' => '驾驶人电话', 'default' => ''],
        'region_id'          => ['type' => 'int', 'required' => false, 'name' => '来访区域', 'default' => 0],
        'valid_start_ts'     => ['type' => 'int', 'required' => true,  'name' => '有效期开始'],
        'valid_end_ts'       => ['type' => 'int', 'required' => true,  'name' => '有效期结束'],
        'remark'             => ['type' => 'str', 'required' => false, 'name' => '备注',   'default' => ''],
    ], false);
    if (is_string($data)) _err($data);

    $g = function ($k) use ($data) { return isset($data[$k]) ? (string)$data[$k] : ''; };

    if (!in_array($data['order_type'], [VEHICLE_TYPE_VISITOR, VEHICLE_TYPE_STAFF], true)) _err('车辆类型错误');
    $data['plate_no'] = trim($g('plate_no'));
    if ($data['plate_no'] === '') _err('车牌号不能为空');
    if (mb_strlen($data['plate_no']) > 16) _err('车牌号过长');
    if ($data['valid_end_ts'] <= $data['valid_start_ts']) _err('有效期结束必须晚于开始');

    $data += [
        'vehicle_type' => $g('vehicle_type'), 'vehicle_color' => $g('vehicle_color'),
        'driver_name' => $g('driver_name'), 'driver_phone' => $g('driver_phone'),
        'remark' => $g('remark'),
    ];

    $regionId = $data['region_id'];
    if ($data['order_type'] === VEHICLE_TYPE_STAFF) {
        if (!$data['emp_id']) _err('员工车辆必须选择员工');
        $emp = table('users')->where("id={$data['emp_id']} AND user_type=1")->field('id,name,mobile')->find();
        if (!$emp) _err('员工不存在');
        if ($data['driver_name'] === '') $data['driver_name'] = (string)$emp['name'];
        if ($data['driver_phone'] === '') $data['driver_phone'] = (string)$emp['mobile'];
        $data['visitor_record_id'] = 0;
    } else {
        $data['emp_id'] = 0;
        if ($data['visitor_record_id'] > 0) {
            $rec = table('visitor_records')->where('id=' . (int)$data['visitor_record_id'])
                ->field('id,visitor_name,visitor_phone,region_id')->find();
            if (!$rec) _err('关联审批单不存在');
            if ($data['driver_name'] === '') $data['driver_name'] = (string)$rec['visitor_name'];
            if ($data['driver_phone'] === '') $data['driver_phone'] = (string)$rec['visitor_phone'];
            if (!$regionId) $regionId = (int)$rec['region_id'];
        }
    }

    if (!$regionId) _err('来访区域不能为空');
    $region = table('visitor_region')->where("id=$regionId")->field('id,region_name')->find();
    if (!$region) _err('来访区域不存在');

    $companionPassIds = _vehicle_companion_pass_clean(i('post.vehicle.companion_pass_ids.*', false, []));
    $companionJson = _vehicle_companion_json_clean(i('post.vehicle.companion_json.*', false, []));

    $dup = table('vehicle_release_orders')->where(
        "plate_no='" . addslashes($data['plate_no']) . "' AND status=" . PASS_STATUS_ACTIVE
    )->count();

    $id = table('vehicle_release_orders')->insert([
        'order_no'           => _vehicle_order_no(),
        'order_type'         => $data['order_type'],
        'plate_no'           => $data['plate_no'],
        'vehicle_type'       => $data['vehicle_type'],
        'vehicle_color'      => $data['vehicle_color'],
        'visitor_record_id'  => $data['visitor_record_id'],
        'emp_id'             => $data['emp_id'],
        'driver_name'        => $data['driver_name'],
        'driver_phone'       => $data['driver_phone'],
        'companion_pass_ids' => $companionPassIds ? json_encode($companionPassIds) : '',
        'companion_json'     => $companionJson ? json_encode($companionJson, JSON_UNESCAPED_UNICODE) : '',
        'region_id'          => $regionId,
        'region_name'        => (string)$region['region_name'],
        'valid_start_ts'     => $data['valid_start_ts'],
        'valid_end_ts'       => $data['valid_end_ts'],
        'status'             => PASS_STATUS_ACTIVE,
        'remark'             => $data['remark'],
        'created_ts'         => time(),
    ]);
    if (!$id) _err('系统错误，保存失败');

    new_event([
        'event_name' => '车辆放行单创建',
        'mode' => 30,
        'description' => "车辆 {$data['plate_no']} → {$region['region_name']}" .
            ($companionPassIds ? "（随车关联" . count($companionPassIds) . "人）" : '') .
            ($companionJson ? "（随车直录" . count($companionJson) . "人）" : ''),
        '_data' => json_encode(['id' => $id, 'plate_no' => $data['plate_no']], JSON_UNESCAPED_UNICODE),
    ]);

    $ret['msg'] = $dup > 0 ? '创建成功（注意：该车牌已存在有效车辆放行单）' : '车辆放行单创建成功';
    $ret['data'] = ['id' => $id, 'order_no' => (string)table('vehicle_release_orders')->where("id=$id")->find('order_no')];
    _success($ret);
}

function vehicle_pass_edit($ret) {
    $id = i('post.vehicle.id.int');
    if (!$id) _err('ID不能为空');

    $row = table('vehicle_release_orders')->where("id=$id")->find();
    if (!$row) _err('车辆放行单不存在');
    $row = $row instanceof ArrayObject ? $row->getArrayCopy() : (array)$row;

    $data = _validate_data('vehicle', [
        'plate_no'       => ['type' => 'str', 'required' => false, 'name' => '车牌号', 'default' => (string)$row['plate_no']],
        'vehicle_type'   => ['type' => 'str', 'required' => false, 'name' => '车型',  'default' => (string)$row['vehicle_type']],
        'vehicle_color'  => ['type' => 'str', 'required' => false, 'name' => '颜色',  'default' => (string)$row['vehicle_color']],
        'driver_name'    => ['type' => 'str', 'required' => false, 'name' => '驾驶人', 'default' => (string)$row['driver_name']],
        'driver_phone'   => ['type' => 'str', 'required' => false, 'name' => '驾驶人电话', 'default' => (string)$row['driver_phone']],
        'valid_start_ts' => ['type' => 'int', 'required' => false, 'name' => '有效期开始', 'default' => (int)$row['valid_start_ts']],
        'valid_end_ts'   => ['type' => 'int', 'required' => false, 'name' => '有效期结束', 'default' => (int)$row['valid_end_ts']],
        'remark'         => ['type' => 'str', 'required' => false, 'name' => '备注',  'default' => (string)$row['remark']],
    ], false);
    if (is_string($data)) _err($data);

    $g = function ($k) use ($data) { return isset($data[$k]) ? (string)$data[$k] : ''; };
    $data['plate_no'] = trim($g('plate_no'));
    if ($data['plate_no'] === '') _err('车牌号不能为空');
    if ($data['valid_end_ts'] <= $data['valid_start_ts']) _err('有效期结束必须晚于开始');
    $data += [
        'vehicle_type' => $g('vehicle_type'), 'vehicle_color' => $g('vehicle_color'),
        'driver_name' => $g('driver_name'), 'driver_phone' => $g('driver_phone'),
        'remark' => $g('remark'),
    ];

    $companionPassIds = _vehicle_companion_pass_clean(i('post.vehicle.companion_pass_ids.*', false, []));
    $companionJson = _vehicle_companion_json_clean(i('post.vehicle.companion_json.*', false, []));
    $data['companion_pass_ids'] = $companionPassIds ? json_encode($companionPassIds) : '';
    $data['companion_json'] = $companionJson ? json_encode($companionJson, JSON_UNESCAPED_UNICODE) : '';

    $affected = table('vehicle_release_orders')->where("id=$id")->update($data);
    if ($affected <= 0) _err('保存失败（数据未变化？）');

    new_event([
        'event_name' => '车辆放行单编辑',
        'mode' => 30,
        'description' => "车辆放行单 #{$id}（{$data['plate_no']}）修改信息",
        '_data' => json_encode(['id' => $id], JSON_UNESCAPED_UNICODE),
    ]);

    $ret['msg'] = '保存成功';
    _success($ret);
}

function vehicle_pass_toggle($ret) {
    $id = i('post.vehicle.id.int');
    if (!$id) _err('ID不能为空');

    $row = table('vehicle_release_orders')->where("id=$id")->field('id,status,plate_no,order_no')->find();
    if (!$row) _err('车辆放行单不存在');

    $newStatus = (int)$row['status'] === PASS_STATUS_ACTIVE ? PASS_STATUS_DISABLED : PASS_STATUS_ACTIVE;
    $affected = table('vehicle_release_orders')->where("id=$id")->update(['status' => $newStatus]);
    if ($affected <= 0) _err('操作失败');

    new_event([
        'event_name' => $newStatus === PASS_STATUS_ACTIVE ? '车辆放行单启用' : '车辆放行单停用',
        'mode' => 30,
        'description' => "车辆放行单 {$row['order_no']}（{$row['plate_no']}）" . ($newStatus === PASS_STATUS_ACTIVE ? '启用' : '停用'),
        '_data' => json_encode(['id' => $id, 'status' => $newStatus], JSON_UNESCAPED_UNICODE),
    ]);

    $ret['msg'] = $newStatus === PASS_STATUS_ACTIVE ? '已启用' : '已停用';
    _success($ret);
}

function vehicle_pass_del($ret) {
    $idStr = i('post.vehicle.id.str');
    if (!$idStr) _err('参数 ID 缺失');
    $ids = array_values(array_filter(array_map('intval', explode(',', $idStr))));
    if (!$ids) _err('参数 ID 无效');
    $idList = implode(',', $ids);

    $orders = table('vehicle_release_orders')->where("id IN ($idList)")->field('id,order_no')->select();
    if (empty($orders)) _err('车辆放行单不存在');

    foreach ((array)$orders as $o) {
        $o = $o instanceof ArrayObject ? $o->getArrayCopy() : (array)$o;
        table('vehicle_access_logs')->where("order_no='" . $o['order_no'] . "'")->delete();
    }
    table('vehicle_release_orders')->where("id IN ($idList)")->delete();

    new_event([
        'event_name' => '车辆放行单删除',
        'mode' => 30,
        'description' => "删除车辆放行单 ID:{$idList}（含通行记录）",
        '_data' => json_encode(['ids' => $ids], JSON_UNESCAPED_UNICODE),
    ]);

    $ret['msg'] = '已删除';
    _success($ret);
}

function vehicle_pass_detail($ret) {
    $id = i('post.vehicle.id.int');
    if (!$id) _err('ID不能为空');

    $row = table('vehicle_release_orders')->where("id=$id")->find();
    if (!$row) _err('车辆放行单不存在');

    $data = _vehicle_row($row);

    $ret['data'] = $data;
    $ret['companions'] = [];
    if (!empty($data['companion_pass_ids'])) {
        $in = implode(',', array_map('intval', $data['companion_pass_ids']));
        $passes = table('release_orders')->where("id IN ($in)")->select();
        $ret['companions'] = array_map('_release_row', (array)$passes);
    }

    $orderNo = (string)$data['order_no'];
    $logs = table('vehicle_access_logs')->where("order_no='$orderNo'")->order('id DESC')->select();
    $ret['logs'] = array_map('_vehicle_log_row', (array)$logs);
    $ret['msg'] = '获取成功';
    _success($ret);
}

function vehicle_pass_query($ret) {
    $plateNo = trim((string)i('post.vehicle.plate_no.str', false, ''));
    if ($plateNo === '') _err('请输入车牌号');

    $row = table('vehicle_release_orders')
        ->where("plate_no='" . addslashes($plateNo) . "' AND status=" . PASS_STATUS_ACTIVE)
        ->order('valid_end_ts DESC')->find();
    if (!$row) _err('该车牌无有效车辆放行单');

    $ret['data'] = _vehicle_row($row);
    $ret['msg'] = '获取成功';
    _success($ret);
}

function _vehicle_log_row($item) {
    $row = $item instanceof ArrayObject ? $item->getArrayCopy() : (array)$item;
    foreach (['order_no', 'plate_no', 'vehicle_type', 'vehicle_color', 'driver_name', 'driver_phone', 'region_name', 'device_sn', 'remark'] as $k) {
        $row[$k] = isset($row[$k]) && $row[$k] !== '' ? i($k . '.html_d', $row) : '';
    }
    foreach (['id', 'order_type', 'companion_count', 'region_id', 'direction', 'pass_ts', 'verify_result', 'created_ts'] as $k) {
        $row[$k] = (int)$row[$k];
    }
    return $row;
}

function vehicle_access_log_list($ret) {
    $page = i('post.page');
    $current = isset($page['current']) ? (int)$page['current'] : 1;
    $pageSize = isset($page['pageSize']) ? (int)$page['pageSize'] : 30;
    if ($pageSize <= 0) $pageSize = 30;

    $db = table('vehicle_access_logs');
    $filter = i('post.filter.*');
    $sql = _parse_table_filter($filter);
    if ($sql['where']) $db = $db->where($sql['where']);
    if ($sql['order']) $db = $db->order($sql['order']);
    else $db = $db->order('id DESC');

    $result = $db->page($current, $pageSize);
    $ret['list'] = array_map('_vehicle_log_row', (array)$result['data']);
    $ret['page'] = ['pageSize' => $pageSize, 'total' => $result['total']];
    _success($ret);
}

function vehicle_access_log_add($ret) {
    $orderNo = trim((string)i('post.access.order_no.str', false, ''));
    $direction = (int)i('post.access.direction.int');
    if ($orderNo === '') _err('请输入车辆放行单号');
    if (!in_array($direction, [1, 2], true)) _err('方向参数错误：1=进场 2=离场');
    $deviceSn = mb_substr((string)i('post.access.device_sn.str', false, ''), 0, 32);
    $plateIn  = trim((string)i('post.access.plate_no.str', false, ''));
    $extra   = mb_substr((string)i('post.access.remark.str', false, ''), 0, 255);

    $now = time();
    $order = table('vehicle_release_orders')->where("order_no='" . addslashes($orderNo) . "'")->find();
    if (!$order) {
        table('vehicle_access_logs')->insert([
            'order_no' => $orderNo, 'order_type' => 0, 'plate_no' => $plateIn,
            'vehicle_type' => '', 'vehicle_color' => '', 'driver_name' => '', 'driver_phone' => '',
            'companion_count' => 0, 'region_id' => 0, 'region_name' => '',
            'direction' => $direction, 'pass_ts' => $now,
            'verify_result' => 1, 'device_sn' => $deviceSn,
            'remark' => '车辆放行单不存在' . ($extra !== '' ? "；{$extra}" : ''), 'created_ts' => $now,
        ]);
        _err('车辆放行单不存在，已登记拒绝记录');
    }
    $order = $order instanceof ArrayObject ? $order->getArrayCopy() : (array)$order;

    $valid = _release_valid($order);

    if ($plateIn !== '' && strcasecmp($plateIn, (string)$order['plate_no']) !== 0) {
        table('vehicle_access_logs')->insert([
            'order_no' => (string)$order['order_no'], 'order_type' => (int)$order['order_type'],
            'plate_no' => $plateIn,
            'vehicle_type' => (string)$order['vehicle_type'], 'vehicle_color' => (string)$order['vehicle_color'],
            'driver_name' => (string)$order['driver_name'], 'driver_phone' => (string)$order['driver_phone'],
            'companion_count' => count(json_decode((string)($order['companion_pass_ids'] ?? ''), true) ?: [])
                + count(json_decode((string)($order['companion_json'] ?? ''), true) ?: []),
            'region_id' => (int)$order['region_id'], 'region_name' => (string)$order['region_name'],
            'direction' => $direction, 'pass_ts' => $now,
            'verify_result' => 1, 'device_sn' => $deviceSn,
            'remark' => '车牌不匹配（单上车牌 ' . $order['plate_no'] . '）' . ($extra !== '' ? "；{$extra}" : ''),
            'created_ts' => $now,
        ]);
        _err('车牌与放行单不匹配，已登记拒绝记录');
    }

    $verifyResult = $valid['valid'] ? 2 : 1;
    $remark = $valid['valid'] ? $extra : ($valid['reason'] . ($extra !== '' ? "；{$extra}" : ''));

    table('vehicle_access_logs')->insert([
        'order_no'        => (string)$order['order_no'],
        'order_type'      => (int)$order['order_type'],
        'plate_no'        => (string)$order['plate_no'],
        'vehicle_type'    => (string)$order['vehicle_type'],
        'vehicle_color'   => (string)$order['vehicle_color'],
        'driver_name'     => (string)$order['driver_name'],
        'driver_phone'    => (string)$order['driver_phone'],
        'companion_count' => count(json_decode((string)($order['companion_pass_ids'] ?? ''), true) ?: [])
            + count(json_decode((string)($order['companion_json'] ?? ''), true) ?: []),
        'region_id'       => (int)$order['region_id'],
        'region_name'     => (string)$order['region_name'],
        'direction'       => $direction,
        'pass_ts'         => $now,
        'verify_result'   => $verifyResult,
        'device_sn'       => $deviceSn,
        'remark'          => $remark,
        'created_ts'      => $now,
    ]);

    new_event([
        'event_name' => '车辆通行登记',
        'mode' => 30,
        'description' => ($direction === 1 ? '进场' : '离场') . '：' . $order['plate_no'] .
            '（' . $order['order_no'] . '，' . ($verifyResult === 2 ? '放行' : '拒绝') . '）',
        '_data' => json_encode(['order_no' => $order['order_no'], 'direction' => $direction, 'verify_result' => $verifyResult], JSON_UNESCAPED_UNICODE),
    ]);

    $ret['msg'] = $verifyResult === 2 ? ($direction === 1 ? '已登记进场（放行）' : '已登记离场（放行）')
        : '已登记（拒绝：' . $valid['reason'] . '）';
    _success($ret);
}
