<?php

route('/api/device_check', 'verify_device_check');
route('/api/qrcode_verify', 'verify_qrcode');
route('/api/visitor_checkin', 'verify_checkin');
route('/api/visitor_checkout', 'verify_checkout');
route('/api/employee_check_list', 'verify_check_list');
route('/api/visitor_list', 'verify_visitor_list');      
route('/system/areas', 'verify_areas');                 
route('/api/employee_search', 'verify_employee_search'); 
route('/api/visitor_register', 'verify_register');      

function _verify_repeat_entry_enabled() {
    $row = table('_config')->where(['vkey' => 'verify_repeat_entry'])->find('vconfig');
    if ($row === null || $row === false) return true;
    return (string)$row !== '0';
}

function _verify_sn() {
    $sn = trim((string)i('post.sn.str', false, ''));
    if ($sn === '') _err('缺少设备SN');
    $device = device_is_authorized($sn);
    if (!$device) _err('设备未授权，请联系管理员添加（SN: ' . $sn . '）');
    $device = $device instanceof ArrayObject ? $device->getArrayCopy() : (array)$device;
    return $device;
}

function _verify_device_areas(array $device) {
    return array_filter(array_map('intval', explode(',', (string)($device['bound_areas'] ?? ''))));
}

function _verify_touch_device($deviceId) {
    table('devices')->where(['id' => (int)$deviceId])->update(['last_heartbeat' => time()]);
}

function _verify_map_status(array $rec) {
    switch ((int)$rec['status']) {
        case 2: return 1;  
        case 8: return 2;  
        case 16: return 3; 
        default: return -1;
    }
}

function _verify_record_row($item) {
    $row = $item instanceof ArrayObject ? $item->getArrayCopy() : (array)$item;
    return [
        'id'              => (int)$row['id'],
        'visitor_name'    => i('html_d', $row['visitor_name']),
        'visitor_phone'   => i('html_d', $row['visitor_phone']),
        'visit_reason'    => i('html_d', $row['visit_reason'] ?? ''),
        'visitor_type'    => i('html_d', $row['visitor_type'] ?? ''),
        'resv_visit_ts'   => (int)$row['resv_visit_ts'],
        'resv_depart_ts'  => (int)($row['resv_depart_ts'] ?? 0),
        'entry_ts'        => (int)($row['entry_ts'] ?? 0),
        'exit_ts'         => (int)($row['exit_ts'] ?? 0),
        'status'          => _verify_map_status($row), 
        'raw_status'      => (int)$row['status'],
        'region_id'       => (int)$row['region_id'],
        'region_name'     => $row['region_name'] ?? '',
        'host_name'       => i('html_d', $row['host_name'] ?? ''),
        'host_department' => i('html_d', $row['org_name'] ?? ''),
        'companion_count' => (int)($row['companion_count'] ?? 0),
        'created_ts'      => (int)$row['created_ts'],
    ];
}

function _verify_find_pass($orderNo) {
    $orderNo = trim($orderNo);
    if ($orderNo === '') _err('缺少放行单号');

    $pass = table('release_orders')->where("order_no='" . addslashes($orderNo) . "'")->find();
    $kind = 'walk';
    if (!$pass) {
        $pass = table('vehicle_release_orders')->where("order_no='" . addslashes($orderNo) . "'")->find();
        $kind = 'vehicle';
    }
    if (!$pass) _err('放行单不存在（' . $orderNo . '）');
    return [$pass instanceof ArrayObject ? $pass->getArrayCopy() : (array)$pass, $kind];
}

function _verify_pass_of_record($recordId) {
    $pass = table('release_orders')->where("visitor_record_id=" . (int)$recordId)->order('id DESC')->find();
    $kind = 'walk';
    if (!$pass) {
        $pass = table('vehicle_release_orders')->where("visitor_record_id=" . (int)$recordId)->order('id DESC')->find();
        $kind = 'vehicle';
    }
    if (!$pass) return [[], $kind];
    return [$pass instanceof ArrayObject ? $pass->getArrayCopy() : (array)$pass, $kind];
}

function _verify_disable_pass($recordId) {
    table('release_orders')->where("visitor_record_id=" . (int)$recordId)->update(['status' => 1]);
    table('vehicle_release_orders')->where("visitor_record_id=" . (int)$recordId)->update(['status' => 1]);
}

function _verify_device_features(array $device) {
    $merged = [];
    foreach (get_system_config() as $item) {
        $item = $item instanceof ArrayObject ? $item->getArrayCopy() : (array)$item;
        $merged[$item['vkey']] = $item['vconfig'];
    }
    if (!empty($device['device_config'])) {
        $cfg = json_decode((string)$device['device_config'], true);
        if (is_array($cfg)) $merged = array_merge($merged, $cfg);
    }
    $enabled = static function (string $key) use ($merged): string {
        return (string)($merged[$key] ?? '1') === '1' ? '1' : '0';
    };
    return [
        'qrcode' => $enabled('verify_qrcode_enabled'),
        'idcard' => $enabled('verify_idcard_enabled'),
        'face'   => $enabled('verify_face_enabled'),
        'method' => (string)($merged['verify_method'] ?? 'any') === 'all' ? 'all' : 'any',
    ];
}

function verify_device_check($ret) {
    $device = _verify_sn();
    $ret['data'] = [
        'device_name' => i('html_d', $device['device_name'] ?? ''),
        'device_type' => $device['device_type'] ?? '',
        'bound_areas' => $device['bound_areas'] ?? '',
        'os_version'  => $device['os_version'] ?? '',
        'features'    => _verify_device_features($device),
    ];
    $ret['msg'] = '设备已授权';
    _verify_touch_device($device['id']);
    _success($ret);
}

function verify_qrcode($ret) {
    $device = _verify_sn();
    $areas = _verify_device_areas($device);

    $code = trim((string)i('post.code.str', false, ''));
    if ($code === '') $code = trim((string)i('post.qrcode.str', false, '')); 
    [$pass, $kind] = _verify_find_pass($code);

    $valid = _release_valid($pass);

    if ($valid['valid'] && !empty($areas) && !in_array((int)$pass['region_id'], $areas, true)) {
        $valid = ['valid' => false, 'reason' => '设备无该区域通行权限'];
    }

    $rec = table('v_visitor_records')->where("id=" . (int)$pass['visitor_record_id'])->find();
    $rec = $rec instanceof ArrayObject ? $rec->getArrayCopy() : (array)$rec;
    if (!$rec) _err('放行单对应的预约单不存在');

    $record = _verify_record_row($rec);
    if (!$valid['valid']) $record['status'] = -1; 

    $personName = $kind === 'vehicle' ? ($pass['driver_name'] ?? '') : ($pass['person_name'] ?? '');
    $personPhone = $kind === 'vehicle' ? ($pass['driver_phone'] ?? '') : ($pass['person_phone'] ?? '');

    new_event([
        'event_name' => '扫码核验',
        'mode' => 20,
        'direction' => 0,
        'visitor_id' => (int)$rec['id'],
        'description' => "设备 {$device['device_sn']} 扫码查验放行单 {$code}（{$personName}）：" . ($valid['valid'] ? '有效' : $valid['reason']),
        '_data' => json_encode(['order_no' => $code, 'kind' => $kind, 'device_sn' => $device['device_sn'], 'valid' => $valid['valid']], JSON_UNESCAPED_UNICODE),
    ]);
    _verify_touch_device($device['id']);

    $ret['data'] = array_merge($record, [
        'id'           => $record['id'], 
        'order_no'     => $code,
        'kind'         => $kind,
        'plate_no'     => $kind === 'vehicle' ? i('html_d', $pass['plate_no'] ?? '') : '',
        'valid'        => $valid['valid'] ? '1' : '0', 
        'reason'       => (string)$valid['reason'],
        'valid_start_ts' => (int)$pass['valid_start_ts'],
        'valid_end_ts'   => (int)$pass['valid_end_ts'],
        'records'      => [$record], 
    ]);
    $ret['msg'] = $valid['valid'] ? '验证成功' : ($valid['reason'] ?: '放行单无效');
    _success($ret);
}

function verify_checkin($ret) {
    $device = _verify_sn();
    [$rec, $pass, $kind] = _verify_resolve_target();

    $repeatEntry = _verify_repeat_entry_enabled();
    $status = (int)$rec['status'];
    if ($status !== 2) {
        if ($status === 8) _err('该访客已签到进场');
        if ($status === 16 && $repeatEntry) {
            table('visitor_records')->where("id=" . (int)$rec['id'])->update(['exit_ts' => 0]);
        } elseif ($status === 16) {
            _err('该访客已离场');
        } else {
            _err('当前状态不可签到（status=' . $rec['status'] . '）');
        }
    }

    $valid = _release_valid($pass);
    if (!$valid['valid']) _err('放行单无效：' . $valid['reason']);

    $areas = _verify_device_areas($device);
    if (!empty($areas) && !in_array((int)$pass['region_id'], $areas, true)) _err('设备无该区域通行权限');

    $now = time();
    table('visitor_records')->where("id=" . (int)$rec['id'])->update([
        'entry_ts' => $now,
        'status'   => 8, 
    ]);

    $personName = $kind === 'vehicle' ? $pass['driver_name'] : $pass['person_name'];
    $personPhone = $kind === 'vehicle' ? $pass['driver_phone'] : $pass['person_phone'];
    $remark = (string)i('post.remark.str', false, '');
    table('access_logs')->insert([
        'order_no'      => $pass['order_no'],
        'order_type'    => (int)$pass['order_type'],
        'person_name'   => $personName,
        'person_phone'  => $personPhone,
        'region_id'     => (int)$pass['region_id'],
        'region_name'   => $pass['region_name'],
        'direction'     => 1, 
        'pass_ts'       => $now,
        'verify_result' => 2, 
        'device_sn'     => $device['device_sn'],
        'remark'        => $remark !== '' ? $remark : "核销签到（{$kind}）",
        'created_ts'    => $now,
    ]);

    new_event([
        'event_name' => '核销签到',
        'mode'       => 20,
        'direction'  => 1,
        'visitor_id' => (int)$rec['id'],
        'description' => "设备 {$device['device_sn']} 核销签到：{$personName} 放行单 {$pass['order_no']}",
        '_data' => json_encode(['order_no' => $pass['order_no'], 'device_sn' => $device['device_sn'], 'kind' => $kind], JSON_UNESCAPED_UNICODE),
    ]);
    _verify_touch_device($device['id']);

    $ret['msg'] = '签到成功';
    $ret['data'] = ['id' => (int)$rec['id'], 'entry_ts' => $now];
    _success($ret);
}

function verify_checkout($ret) {
    $device = _verify_sn();
    [$rec, $pass, $kind] = _verify_resolve_target();

    if ((int)$rec['status'] !== 8) {
        if ((int)$rec['status'] === 16) _err('该访客已签离');
        _err('访客未签到进场，无法签离');
    }

    $now = time();
    table('visitor_records')->where("id=" . (int)$rec['id'])->update([
        'exit_ts' => $now,
        'status'  => 16, 
    ]);

    $repeatEntry = _verify_repeat_entry_enabled();
    if (!$repeatEntry) _verify_disable_pass($rec['id']);

    $personName = $kind === 'vehicle' ? $pass['driver_name'] : $pass['person_name'];
    $personPhone = $kind === 'vehicle' ? $pass['driver_phone'] : $pass['person_phone'];
    table('access_logs')->insert([
        'order_no'      => $pass['order_no'],
        'order_type'    => (int)$pass['order_type'],
        'person_name'   => $personName,
        'person_phone'  => $personPhone,
        'region_id'     => (int)$pass['region_id'],
        'region_name'   => $pass['region_name'],
        'direction'     => 2, 
        'pass_ts'       => $now,
        'verify_result' => 2,
        'device_sn'     => $device['device_sn'],
        'remark'        => "核销签离（{$kind}）",
        'created_ts'    => $now,
    ]);

    new_event([
        'event_name'  => '核销签离',
        'mode'        => 20,
        'direction'   => 2,
        'visitor_id'  => (int)$rec['id'],
        'description' => "设备 {$device['device_sn']} 核销签离：{$personName} 放行单 {$pass['order_no']}",
        '_data' => json_encode(['order_no' => $pass['order_no'], 'device_sn' => $device['device_sn'], 'kind' => $kind], JSON_UNESCAPED_UNICODE),
    ]);
    _verify_touch_device($device['id']);

    $ret['msg'] = '签离成功';
    $ret['data'] = ['id' => (int)$rec['id'], 'exit_ts' => $now];
    _success($ret);
}

function _verify_resolve_target() {
    $id = trim((string)i('post.id.str', false, ''));
    if ($id === '') _err('缺少记录ID');

    if (preg_match('/^\d+$/', $id)) {
        $rec = table('v_visitor_records')->where("id=" . (int)$id)->find();
        $rec = $rec instanceof ArrayObject ? $rec->getArrayCopy() : (array)$rec;
        if (!$rec) _err('预约单不存在');
        
        [$pass, $kind] = _verify_pass_of_record($id);
        if (!$pass) _err('该预约没有放行单（未审批通过）');
        return [$rec, $pass, $kind];
    }

    [$pass, $kind] = _verify_find_pass($id);
    $rec = table('v_visitor_records')->where("id=" . (int)$pass['visitor_record_id'])->find();
    $rec = $rec instanceof ArrayObject ? $rec->getArrayCopy() : (array)$rec;
    if (!$rec) _err('放行单对应的预约单不存在');
    return [$rec, $pass, $kind];
}

function verify_check_list($ret) {
    $device = _verify_sn();

    $mode = (string)i('post.mode.str', false, 'checkin');
    $page = i('post.page');
    $current = isset($page['current']) ? (int)$page['current'] : 1;
    $pageSize = isset($page['pageSize']) ? (int)$page['pageSize'] : 20;
    if ($pageSize <= 0) $pageSize = 20;

    $where = $mode === 'checkout' ? 'status=8' : 'status=2';

    $areas = _verify_device_areas($device);
    if (!empty($areas)) $where .= ' AND region_id IN (' . implode(',', $areas) . ')';

    $candidates = (array)table('v_visitor_records')->where($where)->order('resv_visit_ts ASC')->select();
    $validRows = [];
    foreach ($candidates as $item) {
        [$pass, $kind] = _verify_pass_of_record((int)$item['id']);
        if (!$pass || !_release_valid($pass)['valid']) continue;
        $validRows[] = $item;
    }

    $total = count($validRows);
    $slice = array_slice($validRows, ($current - 1) * $pageSize, $pageSize);
    $out = [];
    foreach ($slice as $item) {
        $row = _verify_record_row($item);
        if ($row['visitor_name'] !== '') $row['visitor_name'] = mb_substr($row['visitor_name'], 0, 1) . '*';
        $row['visitor_phone'] = _mask_phone($row['visitor_phone']);
        $out[] = $row;
    }

    _verify_touch_device($device['id']);
    $ret['data'] = $out;
    $ret['page'] = ['pageSize' => $pageSize, 'total' => $total];
    _success($ret);
}

function verify_visitor_list($ret) {
    _verify_sn();
    client_visitor_list($ret);
}

function verify_areas($ret) {
    $ret['data'] = array_map('_device_region_row', (array)table('visitor_region')->order('id ASC')->select());
    _success($ret);
}

function _device_region_row($item) {
    $row = $item instanceof ArrayObject ? $item->getArrayCopy() : (array)$item;
    $row['id'] = (int)$row['id'];
    return $row;
}

function verify_employee_search($ret) {
    _verify_sn();
    $kw = trim((string)i('post.keyword.str', false, ''));
    if ($kw === '') _err('请输入关键词');

    $page = i('post.page');
    $current = isset($page['current']) ? (int)$page['current'] : 1;
    $pageSize = isset($page['pageSize']) ? (int)$page['pageSize'] : 50;

    $escaped = addslashes($kw);
    $list = table('users')
        ->where("user_type=1 AND (name LIKE '%{$escaped}%' OR mobile LIKE '%{$escaped}%')")
        ->order('id ASC')
        ->page($current, $pageSize);

    $out = [];
    foreach ((array)($list['data'] ?? []) as $item) {
        $r = $item instanceof ArrayObject ? $item->getArrayCopy() : (array)$item;
        $out[] = ['id' => (int)$r['id'], 'name' => i('html_d', $r['name']), 'org_name' => ''];
    }
    $ret['data'] = $out;
    $ret['page'] = ['pageSize' => $pageSize, 'total' => $list['total']];
    _success($ret);
}

function verify_register($ret) {
    $device = _verify_sn();

    $regionId = (int)i('post.area_id.int', false, 0);
    if ($regionId <= 0) $regionId = (int)i('post.region_id.int', false, 0);
    $hostEmpId = (int)i('post.host_emp_id.int', false, 0);
    $name = trim((string)i('post.visitor_name.str', false, ''));
    $phone = trim((string)i('post.visitor_phone.str', false, ''));
    $visitTs = (int)i('post.resv_visit_ts.int', false, 0);
    $departTs = (int)i('post.resv_depart_ts.int', false, 0);
    
    $companions = i('post.companions');
    if (is_string($companions)) $companions = json_decode($companions, true);
    $companionCount = is_array($companions) ? count($companions) : 0;

    if ($name === '') _err('请输入访客姓名');
    if (!preg_match('/^1\d{10}$/', $phone)) _err('请输入正确的手机号');
    if ($visitTs <= 0) _err('请选择到访时间');

    $_POST['approval'] = [
        'visitor_name'    => $name,
        'visitor_phone'   => $phone,
        'visitor_type'    => (string)i('post.id_type.str', false, ''),
        'region_id'       => $regionId,
        'host_emp_id'     => $hostEmpId,
        'visit_reason'    => (string)i('post.visit_reason.str', false, ''),
        'resv_visit_ts'   => $visitTs,
        'resv_depart_ts'  => $departTs,
        'companion_count' => $companionCount,
    ];

    new_event([
        'event_name' => '设备代客登记',
        'mode'       => 20,
        'visitor_id' => 0,
        'description' => "设备 {$device['device_sn']} 代客登记：{$name}（{$phone}）",
        '_data' => json_encode(['device_sn' => $device['device_sn']], JSON_UNESCAPED_UNICODE),
    ]);
    _verify_touch_device($device['id']);

    approval_add($ret);
    
    $ret['msg'] = '登记成功，等待审批';
    _success($ret);
}
