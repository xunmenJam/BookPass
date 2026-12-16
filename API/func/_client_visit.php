<?php

client_route('/client/visitor_record_detail', 'client_visitor_record_detail');
client_route('/client/visitor_list', 'client_visitor_list');
client_route('/client/my_approvals', 'client_my_approvals');
client_route('/client/my_approval_detail', 'client_my_approval_detail');
client_route('/client/my_passes', 'client_my_passes');

function client_visitor_record_detail($ret) {
    $id = i('post.id.int');
    if (!$id) _err('参数错误');

    $row = table('visitor_records')->where("id=$id")->find();
    if (!$row) _err('记录不存在');

    $ret['data'] = [
        'id'             => (int)$row['id'],
        'visitor_name'   => $row['visitor_name'],
        'visitor_phone'  => $row['visitor_phone'],
        'id_type'        => $row['visitor_type'] ?? '',
        'visit_reason'   => $row['visit_reason'] ?? '',
        'resv_visit_ts'  => (int)$row['resv_visit_ts'] ?: null,
        'resv_depart_ts' => (int)$row['resv_depart_ts'] ?: null,
        'entry_ts'       => (int)$row['entry_ts'] ?: null,
        'exit_ts'        => (int)$row['exit_ts'] ?: null,
        'status'         => (int)$row['status'],
        'source'         => (int)$row['source'],
    ];
    _success($ret);
}

function client_visitor_list($ret) {
    $keyword = i('post.keyword.str', false, '');
    $status = i('post.status.int', false, null);
    $current = i('page.current.int', $_POST, 1);
    $pageSize = i('post.page.pageSize.int', false, 30);

    $where = '1=1';
    if ($keyword) {
        $escaped = addslashes($keyword);
        $where .= " AND (visitor_name LIKE '%{$escaped}%' OR visitor_phone LIKE '%{$escaped}%')";
    }
    if ($status !== null) {
        $where .= " AND status={$status}";
    }

    $sortBy = (string)i('post.sort_by.str', false, '');
    $order = $sortBy === 'check'
        ? 'CASE WHEN exit_ts > 0 THEN exit_ts WHEN entry_ts > 0 THEN entry_ts ELSE 0 END DESC, resv_visit_ts DESC'
        : 'resv_visit_ts DESC';
    $list = table('v_visitor_records')
        ->where($where)
        ->order($order)
        ->page($current, $pageSize);

    $data = $list['data'] ?? [];
    $ids = [];
    foreach ($data as $item) {
        $item = $item instanceof ArrayObject ? $item->getArrayCopy() : (array)$item;
        $ids[] = (int)($item['id'] ?? 0);
    }
    $ids = array_values(array_filter($ids));
    $passes = [];
    if (!empty($ids)) {
        $idList = implode(',', $ids);
        foreach ((array)table('release_orders')->where("visitor_record_id IN ($idList)")->order('id DESC')->select() as $pass) {
            $pass = $pass instanceof ArrayObject ? $pass->getArrayCopy() : (array)$pass;
            $rid = (int)($pass['visitor_record_id'] ?? 0);
            if ($rid > 0 && !isset($passes[$rid])) $passes[$rid] = [$pass, 'walk'];
        }
        foreach ((array)table('vehicle_release_orders')->where("visitor_record_id IN ($idList)")->order('id DESC')->select() as $pass) {
            $pass = $pass instanceof ArrayObject ? $pass->getArrayCopy() : (array)$pass;
            $rid = (int)($pass['visitor_record_id'] ?? 0);
            if ($rid > 0 && !isset($passes[$rid])) $passes[$rid] = [$pass, 'vehicle'];
        }
    }
    $out = [];
    foreach ($data as $item) {
        $item = $item instanceof ArrayObject ? $item->getArrayCopy() : (array)$item;
        $rid = (int)($item['id'] ?? 0);
        $row = [
            'id'               => $rid,
            'visitor_name'     => i('html_d', $item['visitor_name'] ?? ''),
            'visitor_phone'    => $item['visitor_phone'] ?? '',
            'id_type'          => $item['id_type'] ?? '',
            'id_number'        => $item['id_number'] ?? '',
            'visit_reason'     => i('html_d', $item['visit_reason'] ?? ''),
            'resv_visit_ts'    => $item['resv_visit_ts'] ?? 0,
            'resv_depart_ts'   => $item['resv_depart_ts'] ?? 0,
            'entry_ts'         => $item['entry_ts'] ?? 0,
            'exit_ts'          => $item['exit_ts'] ?? 0,
            'status'           => $item['status'] ?? 0,
            'source'           => $item['source'] ?? '',
            'region_name'      => $item['region_name'] ?? '',
            'region_code'      => $item['region_code'] ?? '',
            'host_name'        => $item['host_name'] ?? '',
            'host_department'  => $item['org_name'] ?? '',
            'org_name'         => $item['org_name'] ?? '',
            'created_ts'       => $item['created_ts'] ?? 0,
            'form_data'        => $item['form_data'] ?? '',
            'custom_fields'    => $item['custom_fields'] ?? '',
        ];
        if (isset($passes[$rid])) {
            [$pass, $kind] = $passes[$rid];
            $row['pass_kind'] = $kind;
            $row['pass_status'] = (string)(int)($pass['status'] ?? 0);
            $row['pass_valid_start_ts'] = (string)(int)($pass['valid_start_ts'] ?? 0);
            $row['pass_valid_end_ts'] = (string)(int)($pass['valid_end_ts'] ?? 0);
        } else {
            $row['pass_kind'] = '';
            $row['pass_status'] = '0';
            $row['pass_valid_start_ts'] = '0';
            $row['pass_valid_end_ts'] = '0';
        }
        $out[] = $row;
    }

    $ret['data'] = $out;
    $ret['page'] = [
        'pageSize' => $pageSize,
        'total' => $list['total'],
    ];
    _success($ret);
}

function client_my_approvals($ret) {
    $vuid = (int)($ret['auth_user']['vuid'] ?? 0);
    if ($vuid <= 0) _err(['code' => -234, 'msg' => '请先登录']);

    $status = i('post.status.int', false, null);
    $current = i('page.current.int', $_POST, 1);
    $pageSize = i('post.page.pageSize.int', false, 20);

    $where = "user_id={$vuid}";
    if ($status !== null) $where .= " AND status={$status}";

    $list = table('v_visitor_records')->where($where)->order('created_ts DESC, id DESC')->page($current, $pageSize);

    $out = [];
    foreach ((array)($list['data'] ?? []) as $item) {
        $row = (array)$item;
        $rid = (int)$row['id'];
        $logs = table('approval_logs')->where("visitor_record_id={$rid}")->order('id ASC')->select();
        $out[] = [
            'id'             => $rid,
            'region_name'    => $row['region_name'] ?? '',
            'visit_reason'   => i('html_d', $row['visit_reason']),
            'resv_visit_ts'  => $row['resv_visit_ts'],
            'resv_depart_ts' => $row['resv_depart_ts'],
            'status'         => $row['status'],
            'created_ts'     => $row['created_ts'],
            'logs'           => array_map('_approval_log_row', (array)$logs),
        ];
    }

    $ret['data'] = ['list' => $out];
    $ret['page'] = [
        'pageSize' => $pageSize,
        'total' => $list['total'],
    ];
    _success($ret);
}

function client_my_approval_detail($ret) {
    $vuid = (int)($ret['auth_user']['vuid'] ?? 0);
    if ($vuid <= 0) _err(['code' => -234, 'msg' => '请先登录']);

    $id = i('post.id.int');
    if (!$id) _err('参数错误');

    $row = (array)table('v_visitor_records')->where("id={$id}")->find();
    if (!$row) _err('记录不存在');
    if ((int)($row['user_id'] ?? 0) !== $vuid) _err('无权查看该记录');

    $formItems = [];
    $fields = json_decode((string)($row['custom_fields'] ?? ''), true);
    $answers = json_decode((string)($row['form_data'] ?? ''), true);
    if (is_array($fields)) {
        foreach ($fields as $f) {
            if (!is_array($f)) continue;
            $v = $answers[$f['key']] ?? '';
            if (is_array($v)) $v = implode('、', $v);
            $formItems[] = ['label' => (string)($f['label'] ?? ''), 'value' => (string)$v];
        }
    }

    $companions = json_decode((string)($row['companion_data'] ?? ''), true);
    if (!is_array($companions)) $companions = [];

    $logs = table('approval_logs')->where("visitor_record_id={$id}")->order('id ASC')->select();

    $ret['data'] = [
        'id'              => $id,
        'region_name'     => $row['region_name'] ?? '',
        'visit_reason'    => i('html_d', $row['visit_reason']),
        'resv_visit_ts'   => $row['resv_visit_ts'],
        'resv_depart_ts'  => $row['resv_depart_ts'],
        'entry_ts'        => (int)($row['entry_ts'] ?? 0) ?: null,
        'exit_ts'         => (int)($row['exit_ts'] ?? 0) ?: null,
        'status'          => $row['status'],
        'created_ts'      => $row['created_ts'],
        'visitor_name'    => $row['visitor_name'] ?? '',
        'visitor_phone'   => $row['visitor_phone'] ?? '',
        'host_name'       => i('html_d', $row['host_name'] ?? ''),
        'host_mobile'     => $row['host_mobile'] ?? '',
        'host_org_name'   => i('html_d', $row['org_name'] ?? ''),
        'id_type'         => $row['id_type'] ?? '',
        'id_number'       => $row['id_number'] ?? '',
        'companion_count' => $row['companion_count'] ?? 0,
        'companions'      => $companions,
        'form_items'      => $formItems,
        'logs'            => array_map('_approval_log_row', (array)$logs),
    ];
    _success($ret);
}

function client_my_passes($ret) {
    $vuid = (int)($ret['auth_user']['vuid'] ?? 0);
    if ($vuid <= 0) _err(['code' => -234, 'msg' => '请先登录']);

    $status = i('post.status.int', false, null);
    $current = i('page.current.int', $_POST, 1);
    $pageSize = i('post.page.pageSize.int', false, 20);

    $recs = table('visitor_records')->where("user_id={$vuid}")->field('id')->select();
    $ids = [];
    foreach ((array)$recs as $r) {
        $r = $r instanceof ArrayObject ? $r->getArrayCopy() : (array)$r;
        $ids[] = (int)$r['id'];
    }
    if (!$ids) { $ret['data'] = ['list' => []]; $ret['page'] = ['pageSize' => $pageSize, 'total' => 0]; _success($ret); }
    $idList = implode(',', $ids);

    $walk = array_map('_release_row', (array)table('release_orders')->where("visitor_record_id IN ($idList)")->order('id DESC')->select());
    $veh = array_map('_vehicle_row', (array)table('vehicle_release_orders')->where("visitor_record_id IN ($idList)")->order('id DESC')->select());

    $rows = [];
    foreach ($walk as $r) { $r['kind'] = 'walk'; $r['person_phone'] = _mask_phone((string)$r['person_phone']); $rows[] = $r; }
    foreach ($veh as $r) { $r['kind'] = 'vehicle'; $r['driver_phone'] = _mask_phone((string)$r['driver_phone']); $rows[] = $r; }
    
    foreach ($rows as &$r) $r['valid'] = !empty($r['valid']) ? '1' : '0';
    unset($r);
    usort($rows, function ($a, $b) { return (int)$b['created_ts'] <=> (int)$a['created_ts']; });

    if ($status !== null) {
        $want = (int)$status === PASS_STATUS_ACTIVE; 
        $rows = array_values(array_filter($rows, function ($r) use ($want) { return ($r['valid'] === '1') === $want; }));
    }

    $total = count($rows);
    $rows = array_slice($rows, ($current - 1) * $pageSize, $pageSize);

    $ret['data'] = ['list' => $rows];
    $ret['page'] = ['pageSize' => $pageSize, 'total' => $total];
    _success($ret);
}
