<?php

admin_route('/admin/visitor_companions', 'visitor_companions');

function visitor_companions($ret) {
    $id = i('post.visitor.id.int');
    if (!$id) _err('参数错误');

    $rec = table('visitor_records')->where("id=$id")->find();
    if (!$rec) _err('记录不存在');

    $rows = json_decode((string)($rec['companion_data'] ?? ''), true);
    if (!is_array($rows)) $rows = [];

    $orders = table('release_orders')->where("visitor_record_id=$id")->select();
    $compOrders = [];
    foreach ($orders as $o) {
        if (strpos((string)$o['remark'], '随行人员') === 0) {
            $compOrders[(string)$o['person_phone']] = (string)$o['order_no'];
        }
    }

    $list = [];
    $seq = 0;
    foreach ($rows as $c) {
        if (!is_array($c)) continue;
        $seq++;
        $phone = (string)($c['phone'] ?? '');
        $extra = [];
        foreach ($c as $k => $v) {
            if ($k === 'name' || $k === 'phone') continue;
            if (is_array($v)) $v = implode(',', $v);
            $extra[] = ['key' => (string)$k, 'value' => (string)$v];
        }
        $list[] = [
            'id'           => 'c' . $seq,
            'seq'          => $seq,
            'visitor_name' => (string)($c['name'] ?? '随行人员' . $seq),
            'visitor_phone' => $phone,
            'order_no'     => $compOrders[$phone] ?? '',
            'extra'        => $extra,
            '_isCompanion' => true,
        ];
    }

    $ret['msg'] = '获取成功';
    $ret['data'] = ['list' => $list];
    _success($ret);
}
