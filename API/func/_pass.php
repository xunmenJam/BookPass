<?php

admin_route('/admin/pass_list', 'pass_list');
admin_route('/admin/pass_add', 'pass_add');
admin_route('/admin/pass_edit', 'pass_edit');
admin_route('/admin/pass_toggle', 'pass_toggle');
admin_route('/admin/pass_del', 'pass_del');
admin_route('/admin/pass_detail', 'pass_detail');
admin_route('/admin/pass_query', 'pass_query');
admin_route('/admin/access_log_list', 'access_log_list');
admin_route('/admin/access_log_add', 'access_log_add');

const PASS_TYPE_VISITOR = 1; 
const PASS_TYPE_STAFF   = 2; 

const PASS_STATUS_DISABLED = 1; 
const PASS_STATUS_ACTIVE   = 2; 

const PASS_VALIDATE_CONFIG = [
    'emp_id'         => ['type' => 'int', 'required' => true,  'name' => '员工'],
    'region_id'      => ['type' => 'int', 'required' => true,  'name' => '可通行区域'],
    'valid_start_ts' => ['type' => 'int', 'required' => true,  'name' => '有效期开始'],
    'valid_end_ts'   => ['type' => 'int', 'required' => true,  'name' => '有效期结束'],
    'person_no'      => ['type' => 'str', 'required' => false, 'name' => '工号/证件号', 'default' => ''],
    'remark'         => ['type' => 'str', 'required' => false, 'name' => '备注', 'default' => ''],
];

function _release_row($item) {
    $row = $item instanceof ArrayObject ? $item->getArrayCopy() : (array)$item;
    foreach (['person_name', 'person_phone', 'person_no', 'region_name', 'remark'] as $k) {
        $row[$k] = isset($row[$k]) && $row[$k] !== '' ? i($k . '.html_d', $row) : '';
    }
    foreach (['id', 'order_type', 'visitor_record_id', 'emp_id', 'region_id', 'valid_start_ts', 'valid_end_ts', 'status', 'created_ts'] as $k) {
        $row[$k] = (int)$row[$k];
    }
    $row += _release_valid($row);
    return $row;
}

function _access_log_row($item) {
    $row = $item instanceof ArrayObject ? $item->getArrayCopy() : (array)$item;
    foreach (['person_name', 'person_phone', 'region_name', 'remark', 'device_sn'] as $k) {
        $row[$k] = isset($row[$k]) && $row[$k] !== '' ? i($k . '.html_d', $row) : '';
    }
    foreach (['id', 'order_type', 'region_id', 'direction', 'pass_ts', 'verify_result', 'created_ts'] as $k) {
        $row[$k] = (int)$row[$k];
    }
    return $row;
}

function _release_valid(array $row) {
    $now = time();
    if ((int)$row['status'] !== PASS_STATUS_ACTIVE) return ['valid' => false, 'reason' => '已停用'];
    if ($now < (int)$row['valid_start_ts']) return ['valid' => false, 'reason' => '未生效'];
    if ($now > (int)$row['valid_end_ts']) return ['valid' => false, 'reason' => '已过期'];
    return ['valid' => true, 'reason' => ''];
}

function _release_order_no() {
    for ($i = 0; $i < 5; $i++) {
        $no = 'FP' . date('ymd') . str_pad((string)mt_rand(0, 9999), 4, '0', STR_PAD_LEFT);
        $exists = table('release_orders')->where("order_no='$no'")->find('id');
        if (!$exists) return $no;
    }
    _err('单号生成失败，请重试');
}

function _release_create_for_visitor(array $rec, $regionName = '') {
    if ($regionName === '') {
        $regionName = (string)table('visitor_region')->where('id=' . (int)$rec['region_id'])->find('region_name');
    }
    $start = (int)$rec['resv_visit_ts'] > 0 ? (int)$rec['resv_visit_ts'] : time();
    $end = (int)$rec['resv_depart_ts'] > 0 ? (int)$rec['resv_depart_ts'] : strtotime('today 23:59:59');
    if ($end < $start) $end = $start + 86400;

    $orderNo = _release_insert_one($rec, $regionName, $start, $end,
        (string)$rec['visitor_name'], (string)$rec['visitor_phone'], '',
        '审批通过自动生成（审批单 #' . (int)$rec['id'] . '）');
    if ($orderNo === '') return '';

    $companions = json_decode((string)($rec['companion_data'] ?? ''), true);
    if (is_array($companions) && count($companions) > 0) {
        $seq = 0;
        foreach ($companions as $c) {
            if (!is_array($c)) continue;
            $seq++;
            $cName = trim((string)($c['name'] ?? ''));
            if ($cName === '') $cName = '随行人员' . $seq;
            _release_insert_one($rec, $regionName, $start, $end,
                $cName, (string)($c['phone'] ?? ''), '',
                '随行人员放行单（审批单 #' . (int)$rec['id'] . ' 第 ' . $seq . ' 位）');
        }
    }
    return $orderNo;
}

function _release_insert_one(array $rec, $regionName, $start, $end, $personName, $personPhone, $personNo, $remark) {
    $id = table('release_orders')->insert([
        'order_no'          => _release_order_no(),
        'order_type'        => PASS_TYPE_VISITOR,
        'visitor_record_id' => (int)$rec['id'],
        'emp_id'            => 0,
        'person_name'       => $personName,
        'person_phone'      => $personPhone,
        'person_no'         => $personNo,
        'region_id'         => (int)$rec['region_id'],
        'region_name'       => $regionName,
        'valid_start_ts'    => $start,
        'valid_end_ts'      => $end,
        'status'            => PASS_STATUS_ACTIVE,
        'remark'            => $remark,
        'created_ts'        => time(),
    ]);
    return $id ? (string)table('release_orders')->where("id=$id")->find('order_no') : '';
}

function pass_list($ret) {
    $page = i('post.page');
    $current = isset($page['current']) ? (int)$page['current'] : 1;
    $pageSize = isset($page['pageSize']) ? (int)$page['pageSize'] : 30;
    if ($pageSize <= 0) $pageSize = 30;

    $db = table('release_orders');
    $filter = i('post.filter.*');
    $sql = _parse_table_filter($filter);
    if ($sql['where']) $db = $db->where($sql['where']);
    if ($sql['order']) $db = $db->order($sql['order']);
    else $db = $db->order('id DESC');

    $result = $db->page($current, $pageSize);
    $ret['list'] = array_map('_release_row', (array)$result['data']);
    $ret['page'] = ['pageSize' => $pageSize, 'total' => $result['total']];
    _success($ret);
}

function pass_add($ret) {
    $data = _validate_data('pass', PASS_VALIDATE_CONFIG, false);
    if (is_string($data)) _err($data);

    if ($data['valid_end_ts'] <= $data['valid_start_ts']) _err('有效期结束必须晚于开始');

    $emp = table('users')->where("id={$data['emp_id']} AND user_type=1")->field('id,name,mobile')->find();
    if (!$emp) _err('员工不存在');

    $region = table('visitor_region')->where("id={$data['region_id']}")->field('id,region_name')->find();
    if (!$region) _err('可通行区域不存在');

    $dup = table('release_orders')->where(
        "order_type=" . PASS_TYPE_STAFF . " AND emp_id={$data['emp_id']} AND region_id={$data['region_id']} AND status=" . PASS_STATUS_ACTIVE
    )->count();

    $id = table('release_orders')->insert([
        'order_no'       => _release_order_no(),
        'order_type'     => PASS_TYPE_STAFF,
        'visitor_record_id' => 0,
        'emp_id'         => $data['emp_id'],
        'person_name'    => $emp['name'],
        'person_phone'   => (string)$emp['mobile'],
        'person_no'      => $data['person_no'],
        'region_id'      => $data['region_id'],
        'region_name'    => $region['region_name'],
        'valid_start_ts' => $data['valid_start_ts'],
        'valid_end_ts'   => $data['valid_end_ts'],
        'status'         => PASS_STATUS_ACTIVE,
        'remark'         => $data['remark'],
        'created_ts'     => time(),
    ]);
    if (!$id) _err('系统错误，保存失败');

    new_event([
        'event_name' => '放行单创建',
        'mode' => 30,
        'description' => "员工放行单：{$emp['name']} → {$region['region_name']}",
        '_data' => json_encode(['id' => $id, 'order_no' => (string)table('release_orders')->where("id=$id")->find('order_no')], JSON_UNESCAPED_UNICODE),
    ]);

    $ret['msg'] = $dup > 0 ? '创建成功（注意：该员工在此区域已存在有效放行单）' : '放行单创建成功';
    $ret['data'] = ['id' => $id, 'order_no' => (string)table('release_orders')->where("id=$id")->find('order_no')];
    _success($ret);
}

function pass_edit($ret) {
    $id = i('post.pass.id.int');
    if (!$id) _err('ID不能为空');

    $row = table('release_orders')->where("id=$id")->find();
    if (!$row) _err('放行单不存在');

    $data = _validate_data('pass', [
        'valid_start_ts' => ['type' => 'int', 'required' => false, 'name' => '有效期开始', 'default' => (int)$row['valid_start_ts']],
        'valid_end_ts'   => ['type' => 'int', 'required' => false, 'name' => '有效期结束', 'default' => (int)$row['valid_end_ts']],
        'person_no'      => ['type' => 'str', 'required' => false, 'name' => '工号/证件号', 'default' => (string)$row['person_no']],
        'remark'         => ['type' => 'str', 'required' => false, 'name' => '备注', 'default' => (string)$row['remark']],
    ], false);
    if (is_string($data)) _err($data);
    if ($data['valid_end_ts'] <= $data['valid_start_ts']) _err('有效期结束必须晚于开始');

    $affected = table('release_orders')->where("id=$id")->update($data);
    if ($affected <= 0) _err('保存失败（数据未变化？）');

    new_event([
        'event_name' => '放行单编辑',
        'mode' => 30,
        'description' => "放行单 #{$id} 修改有效期/备注",
        '_data' => json_encode(['id' => $id], JSON_UNESCAPED_UNICODE),
    ]);

    $ret['msg'] = '保存成功';
    _success($ret);
}

function pass_toggle($ret) {
    $id = i('post.pass.id.int');
    if (!$id) _err('ID不能为空');

    $row = table('release_orders')->where("id=$id")->field('id,status,person_name,order_no')->find();
    if (!$row) _err('放行单不存在');

    $newStatus = (int)$row['status'] === PASS_STATUS_ACTIVE ? PASS_STATUS_DISABLED : PASS_STATUS_ACTIVE;
    $affected = table('release_orders')->where("id=$id")->update(['status' => $newStatus]);
    if ($affected <= 0) _err('操作失败');

    new_event([
        'event_name' => $newStatus === PASS_STATUS_ACTIVE ? '放行单启用' : '放行单停用',
        'mode' => 30,
        'description' => "放行单 {$row['order_no']}（{$row['person_name']}）" . ($newStatus === PASS_STATUS_ACTIVE ? '启用' : '停用'),
        '_data' => json_encode(['id' => $id, 'status' => $newStatus], JSON_UNESCAPED_UNICODE),
    ]);

    $ret['msg'] = $newStatus === PASS_STATUS_ACTIVE ? '已启用' : '已停用';
    _success($ret);
}

function pass_del($ret) {
    $idStr = i('post.pass.id.str');
    if (!$idStr) _err('参数 ID 缺失');
    $ids = array_values(array_filter(array_map('intval', explode(',', $idStr))));
    if (!$ids) _err('参数 ID 无效');
    $idList = implode(',', $ids);

    $orders = table('release_orders')->where("id IN ($idList)")->field('id,order_no')->select();
    if (empty($orders)) _err('放行单不存在');

    foreach ((array)$orders as $o) {
        $o = $o instanceof ArrayObject ? $o->getArrayCopy() : (array)$o;
        table('access_logs')->where("order_no='" . $o['order_no'] . "'")->delete();
    }
    table('release_orders')->where("id IN ($idList)")->delete();

    new_event([
        'event_name' => '放行单删除',
        'mode' => 30,
        'description' => "删除放行单 ID:{$idList}（含通行记录）",
        '_data' => json_encode(['ids' => $ids], JSON_UNESCAPED_UNICODE),
    ]);

    $ret['msg'] = '已删除';
    _success($ret);
}

function pass_detail($ret) {
    $id = i('post.pass.id.int');
    if (!$id) _err('ID不能为空');

    $row = table('release_orders')->where("id=$id")->find();
    if (!$row) _err('放行单不存在');

    $ret['data'] = _release_row($row);
    $orderNo = (string)$row['order_no'];
    $logs = table('access_logs')->where("order_no='$orderNo'")->order('id DESC')->select();
    $ret['logs'] = array_map('_access_log_row', (array)$logs);
    $ret['msg'] = '获取成功';
    _success($ret);
}

function pass_query($ret) {
    $orderNo = trim((string)i('post.pass.order_no.str', false, ''));
    if ($orderNo === '') _err('请输入放行单号');

    $row = table('release_orders')->where("order_no='" . addslashes($orderNo) . "'")->find();
    if (!$row) _err('放行单不存在');

    $ret['data'] = _release_row($row);
    $ret['msg'] = '获取成功';
    _success($ret);
}

function access_log_list($ret) {
    $page = i('post.page');
    $current = isset($page['current']) ? (int)$page['current'] : 1;
    $pageSize = isset($page['pageSize']) ? (int)$page['pageSize'] : 30;
    if ($pageSize <= 0) $pageSize = 30;

    $db = table('access_logs');
    $filter = i('post.filter.*');
    $sql = _parse_table_filter($filter);
    if ($sql['where']) $db = $db->where($sql['where']);
    if ($sql['order']) $db = $db->order($sql['order']);
    else $db = $db->order('id DESC');

    $result = $db->page($current, $pageSize);
    $ret['list'] = array_map('_access_log_row', (array)$result['data']);
    $ret['page'] = ['pageSize' => $pageSize, 'total' => $result['total']];
    _success($ret);
}

function access_log_add($ret) {
    $orderNo = trim((string)i('post.access.order_no.str', false, ''));
    $direction = (int)i('post.access.direction.int');
    if ($orderNo === '') _err('请输入放行单号');
    if (!in_array($direction, [1, 2], true)) _err('方向参数错误：1=进场 2=离场');
    $deviceSn = mb_substr((string)i('post.access.device_sn.str', false, ''), 0, 32);
    $extra = mb_substr((string)i('post.access.remark.str', false, ''), 0, 255);

    $now = time();
    $order = table('release_orders')->where("order_no='" . addslashes($orderNo) . "'")->find();
    if (!$order) {
        table('access_logs')->insert([
            'order_no' => $orderNo, 'order_type' => 0, 'person_name' => '', 'person_phone' => '',
            'region_id' => 0, 'region_name' => '', 'direction' => $direction, 'pass_ts' => $now,
            'verify_result' => 1, 'device_sn' => $deviceSn,
            'remark' => '单号不存在' . ($extra !== '' ? "；{$extra}" : ''), 'created_ts' => $now,
        ]);
        _err('放行单不存在，已登记拒绝记录');
    }
    $order = $order instanceof ArrayObject ? $order->getArrayCopy() : (array)$order;

    $valid = _release_valid($order);
    $verifyResult = $valid['valid'] ? 2 : 1;
    $remark = $valid['valid'] ? $extra : ($valid['reason'] . ($extra !== '' ? "；{$extra}" : ''));

    table('access_logs')->insert([
        'order_no'      => (string)$order['order_no'],
        'order_type'    => (int)$order['order_type'],
        'person_name'   => (string)$order['person_name'],
        'person_phone'  => (string)$order['person_phone'],
        'region_id'     => (int)$order['region_id'],
        'region_name'   => (string)$order['region_name'],
        'direction'     => $direction,
        'pass_ts'       => $now,
        'verify_result' => $verifyResult,
        'device_sn'     => $deviceSn,
        'remark'        => $remark,
        'created_ts'    => $now,
    ]);

    new_event([
        'event_name' => $verifyResult === 2 ? '通行放行' : '通行拒绝',
        'mode' => 30,
        'description' => "放行单 {$order['order_no']}（{$order['person_name']}）" .
            ($direction === 1 ? '进场' : '离场') . ($verifyResult === 2 ? '放行' : '拒绝：' . $valid['reason']),
        '_data' => json_encode(['order_no' => $order['order_no'], 'direction' => $direction, 'verify_result' => $verifyResult], JSON_UNESCAPED_UNICODE),
    ]);

    $ret['data'] = ['verify_result' => $verifyResult, 'reason' => $valid['reason']];
    $ret['msg'] = $verifyResult === 2 ? '放行成功' : '已拒绝：' . $valid['reason'];
    _success($ret);
}
