<?php

admin_route('/admin/approval_list', 'approval_list');
admin_route('/admin/approval_add', 'approval_add');
admin_route('/admin/approval_audit', 'approval_audit');
admin_route('/admin/approval_detail', 'approval_detail');
admin_route('/admin/approval_log_list', 'approval_log_list');
admin_route('/admin/approval_cc_set', 'approval_cc_set');
admin_route('/admin/visitor_record_list', 'approval_list'); 

const APPROVAL_STATUS_PENDING = 1; 
const APPROVAL_STATUS_PASSED  = 2; 
const APPROVAL_STATUS_REJECTED = 4; 
const APPROVAL_STATUS_IN = 8;      
const APPROVAL_STATUS_OUT = 16;    

const APPROVAL_VALIDATE_ADD_CONFIG = [
    'visitor_name'  => ['type' => 'str', 'required' => true,  'name' => '访客姓名'],
    'visitor_phone' => ['type' => 'str', 'required' => true,  'name' => '访客电话'],
    'visitor_type'  => ['type' => 'str', 'required' => false, 'name' => '访客类型', 'default' => '一般事务'],
    'region_id'     => ['type' => 'int', 'required' => true,  'name' => '来访区域'],
    'host_emp_id'   => ['type' => 'int', 'required' => true,  'name' => '被访员工ID'],
    'visit_reason'  => ['type' => 'str', 'required' => false, 'name' => '来访事由', 'default' => ''],
    'resv_visit_ts' => ['type' => 'int', 'required' => true,  'name' => '预约到访时间'],
    'resv_depart_ts'=> ['type' => 'int', 'required' => false, 'name' => '预约离场时间', 'default' => 0],
    'companion_count' => ['type' => 'int', 'required' => false, 'name' => '随行人数', 'default' => 0],
    'cc_admins'      => ['type' => 'str', 'required' => false, 'name' => '抄送查看人ID（逗号分隔）', 'default' => ''],
];

function _approval_row($item) {
    $row = $item instanceof ArrayObject ? $item->getArrayCopy() : (array)$item;
    foreach (['form_data', 'custom_fields'] as $k) {
        $row[$k] = !empty($row[$k]) ? i($k . '.html_d', $row) : '';
    }
    $vehicles = json_decode((string)($row['vehicles_json'] ?? ''), true);
    $row['vehicles'] = is_array($vehicles) ? $vehicles : [];
    return $row;
}

function _approval_vehicles_clean($input) {
    $list = [];
    $seen = [];
    foreach ((array)$input as $v) {
        $v = (array)$v;
        $plate = trim((string)($v['plate_no'] ?? ''));
        if ($plate === '') continue; 
        $key = mb_strtolower($plate);
        if (isset($seen[$key])) continue;
        $seen[$key] = true;
        $list[] = [
            'plate_no'      => mb_substr($plate, 0, 16),
            'vehicle_type'  => mb_substr(trim((string)($v['vehicle_type'] ?? '')), 0, 32),
            'vehicle_color' => mb_substr(trim((string)($v['vehicle_color'] ?? '')), 0, 16),
            'driver_name'   => mb_substr(trim((string)($v['driver_name'] ?? '')), 0, 64),
            'driver_phone'  => mb_substr(trim((string)($v['driver_phone'] ?? '')), 0, 32),
        ];
    }
    return $list;
}

function _approval_log_row($item) {
    $row = $item instanceof ArrayObject ? $item->getArrayCopy() : (array)$item;
    $row['remark'] = !empty($row['remark']) ? i('remark.html_d', $row) : '';
    $loginid = (string)table('manage')->where("id=" . (int)$row['auditor_id'])->find('loginid');
    $row['auditor_name'] = $loginid !== '' ? $loginid : ('#' . $row['auditor_id']);
    return $row;
}

function approval_list($ret) {
    $page = i('post.page');
    $current = isset($page['current']) ? (int)$page['current'] : 1;
    $pageSize = isset($page['pageSize']) ? (int)$page['pageSize'] : 30;
    if ($pageSize <= 0) $pageSize = 30;

    $db = table('v_visitor_records');
    $filter = i('post.filter.*');
    $sql = _parse_table_filter($filter);
    if ($sql['where']) $db = $db->where($sql['where']);
    if ($sql['order']) $db = $db->order($sql['order']);
    else $db = $db->order('id DESC');

    $result = $db->page($current, $pageSize);
    $ret['list'] = array_map('_approval_row', (array)$result['data']);
    $ret['page'] = ['pageSize' => $pageSize, 'total' => $result['total']];
    _success($ret);
}

function approval_add($ret) {
    $data = _validate_data('approval', APPROVAL_VALIDATE_ADD_CONFIG, false);
    if (is_string($data)) _err($data);

    if ($data['resv_visit_ts'] <= 0) _err('预约到访时间无效');

    $region = table('visitor_region')->where("id={$data['region_id']}")->field('id,region_name')->find();
    if (!$region) _err('来访区域不存在');

    $emp = table('users')->where("id={$data['host_emp_id']} AND user_type=1")->field('id,name')->find();
    if (!$emp) _err('被访员工不存在');

    $now = time();
    $vehicles = _approval_vehicles_clean(i('post.approval.vehicles.*', false, []));
    $insert = $data + [
        'source' => 2, 
        'status' => APPROVAL_STATUS_PENDING,
        'form_data' => '{}',
        'vehicles_json' => $vehicles ? json_encode($vehicles, JSON_UNESCAPED_UNICODE) : '',
        'created_ts' => $now,
    ];
    $id = table('visitor_records')->insert($insert);
    if (!$id) _err('系统错误，保存失败');

    [$flowVer, $flowNode] = _flow_init_for_record($id);

    new_event([
        'event_name' => '审批单新增',
        'mode' => 20,
        'visitor_id' => $id,
        'description' => "管理员代建审批单：{$data['visitor_name']}({$data['visitor_phone']}) → {$region['region_name']}",
        '_data' => json_encode(['id' => $id, 'visitor_name' => $data['visitor_name']], JSON_UNESCAPED_UNICODE),
    ]);

    $ret['msg'] = '审批单创建成功（待审）';
    $ret['data'] = ['id' => $id];
    _success($ret);
}

function approval_audit($ret) {
    $idStr = i('post.approval.id.str');
    if (!$idStr) _err('参数 ID 缺失');

    $result = (int)i('post.approval.result.int');
    if (!in_array($result, [1, 2], true)) _err('审批结果参数错误：1=驳回 2=通过');

    $remark = (string)i('post.approval.remark.str', false, '');
    if ($remark !== '') $remark = mb_substr($remark, 0, 255);

    $ids = array_values(array_filter(array_map('intval', explode(',', $idStr))));
    if (!$ids) _err('参数 ID 无效');
    $idList = implode(',', $ids);

    $records = table('visitor_records')->where("id IN ($idList) AND status=" . APPROVAL_STATUS_PENDING)->select();
    if (empty($records)) _err('未找到待审的审批单，或已被处理');

    $uid = (int)($ret['auth_user']['id'] ?? 0);

    $finalRecs = [];          
    $flowNext = [];           
    $waitSign = [];           
    foreach ($records as $rec) {
        $rec = $rec instanceof ArrayObject ? $rec->getArrayCopy() : (array)$rec;
        if ($result === 2 && (int)($rec['flow_version'] ?? 0) > 0 && (string)($rec['current_node'] ?? '') !== '') {
            $flow = _flow_by_version($rec['flow_version']);
            if ($flow) {
                $curNode = (string)$rec['current_node'];
                
                $sign = _flow_sign_check($flow, $curNode, $rec['id'], $uid);
                if ($sign !== null) {
                    if ($sign === false) _err("审批单 #{$rec['id']} 您已审批过该节点，等待其他审批人");
                    $waitSign[$rec['id']] = $sign; 
                    continue; 
                }
                $adv = _flow_advance($flow, $curNode, $rec);
                if (!empty($adv['cc_add'])) $rec['_cc_add'] = $adv['cc_add']; 
                if ($adv['type'] === 'approval') {
                    $flowNext[$rec['id']] = [
                        'node'  => $adv['next'],
                        'label' => _flow_node_label($flow, $adv['next']),
                        'path'  => $adv['path'],
                        'from'  => $curNode,
                        'cc_add' => $adv['cc_add'],
                    ];
                    continue; 
                }
            }
        }
        $finalRecs[] = $rec;
    }

    $newStatus = $result === 2 ? APPROVAL_STATUS_PASSED : APPROVAL_STATUS_REJECTED;
    $affected = 0;
    $now = time();
    
    foreach ($waitSign as $rid => $sign) {
        table('approval_logs')->insert([
            'visitor_record_id' => $rid,
            'auditor_id' => $uid,
            'result' => 2,
            'remark' => $remark,
            'created_ts' => $now,
            'node' => $sign['node'],
        ]);
        new_event([
            'event_name' => '会签通过',
            'mode' => 20,
            'visitor_id' => $rid,
            'description' => "审批单 #{$rid} 「{$sign['label']}」{$sign['signed']}/{$sign['total']} 人已通过" . ($remark !== '' ? "：{$remark}" : ''),
            '_data' => json_encode(['id' => $rid, 'node' => $sign['node'], 'signed' => $sign['signed'], 'total' => $sign['total']], JSON_UNESCAPED_UNICODE),
        ]);
        $affected++;
    }
    foreach ($finalRecs as $rec) {
        if (!empty($rec['_cc_add'])) {
            $merged = array_filter(array_merge(
                array_map('intval', explode(',', (string)($rec['cc_admins'] ?? ''))),
                (array)$rec['_cc_add']
            ));
            table('visitor_records')->where("id=" . (int)$rec['id'])->update(['cc_admins' => implode(',', array_unique($merged))]);
        }
    }
    if ($finalRecs) {
        $finalIds = implode(',', array_column($finalRecs, 'id'));
        $affected = (int)table('visitor_records')->where("id IN ($finalIds) AND status=" . APPROVAL_STATUS_PENDING)->update(['status' => $newStatus]);
    }
    
    foreach ($flowNext as $rid => $adv) {
        $update = ['current_node' => $adv['node']];
        if (!empty($adv['cc_add'])) {
            $rec = table('visitor_records')->where("id=$rid")->field('cc_admins')->find();
            $rec = $rec instanceof ArrayObject ? $rec->getArrayCopy() : (array)$rec;
            $merged = array_filter(array_merge(
                array_map('intval', explode(',', (string)($rec['cc_admins'] ?? ''))),
                (array)$adv['cc_add']
            ));
            $update['cc_admins'] = implode(',', array_unique($merged));
        }
        table('visitor_records')->where("id=$rid AND status=" . APPROVAL_STATUS_PENDING)->update($update);
        $affected++;
    }
    
    if ($affected <= 0) _err('审批失败');

    $passedOrders = [];
    $passedVehicleOrders = [];
    
    foreach ($flowNext as $rid => $adv) {
        $flowNote = '节点审批通过，流转至「' . $adv['label'] . '」' . ($remark !== '' ? "：{$remark}" : '');
        table('approval_logs')->insert([
            'visitor_record_id' => $rid,
            'auditor_id' => $uid,
            'result' => 2,
            'remark' => mb_substr($flowNote, 0, 255),
            'created_ts' => $now,
            'node' => $adv['from'] ?? '',
        ]);
        new_event([
            'event_name' => '审批流转',
            'mode' => 20,
            'visitor_id' => $rid,
            'description' => "审批单 #{$rid} " . $flowNote,
            '_data' => json_encode(['id' => $rid, 'next_node' => $adv['node']], JSON_UNESCAPED_UNICODE),
        ]);
    }
    foreach ($finalRecs as $rec) {
        table('approval_logs')->insert([
            'visitor_record_id' => $rec['id'],
            'auditor_id' => $uid,
            'result' => $result,
            'remark' => $remark,
            'created_ts' => $now,
            'node' => (string)($rec['current_node'] ?? ''),
        ]);
        new_event([
            'event_name' => $result === 2 ? '审批通过' : '审批驳回',
            'mode' => 20,
            'visitor_id' => $rec['id'],
            'description' => "审批单 {$rec['visitor_name']}({$rec['visitor_phone']}) " . ($result === 2 ? '通过' : '驳回') . ($remark !== '' ? "：{$remark}" : ''),
            '_data' => json_encode(['id' => $rec['id'], 'result' => $result, 'remark' => $remark], JSON_UNESCAPED_UNICODE),
        ]);
        
        if ($result === 2) {
            $orderNo = _release_create_for_visitor($rec);
            if ($orderNo !== '') {
                $passedOrders[] = ['id' => $rec['id'], 'order_no' => $orderNo, 'visitor_name' => $rec['visitor_name']];
                new_event([
                    'event_name' => '放行单生成',
                    'mode' => 30,
                    'description' => "审批单 #{$rec['id']} 通过，自动生成放行单 {$orderNo}（{$rec['visitor_name']}）",
                    '_data' => json_encode(['order_no' => $orderNo, 'visitor_record_id' => $rec['id']], JSON_UNESCAPED_UNICODE),
                ]);
            }
            $vehicles = json_decode((string)($rec['vehicles_json'] ?? ''), true);
            if (is_array($vehicles)) {
                foreach ($vehicles as $vehicle) {
                    $vpNo = _vehicle_create_for_approval($rec, (array)$vehicle);
                    if ($vpNo !== '') {
                        $passedVehicleOrders[] = [
                            'id' => $rec['id'], 'order_no' => $vpNo,
                            'plate_no' => (string)$vehicle['plate_no'],
                        ];
                        new_event([
                            'event_name' => '车辆放行单生成',
                            'mode' => 30,
                            'visitor_id' => $rec['id'],
                            'description' => "审批单 {$rec['id']} 通过，自动生成车辆放行单 {$vpNo}（{$vehicle['plate_no']}）",
                            '_data' => json_encode(['order_no' => $vpNo, 'plate_no' => $vehicle['plate_no']], JSON_UNESCAPED_UNICODE),
                        ]);
                    }
                }
            }
        }
    }
    if (!empty($passedOrders)) $ret['orders'] = $passedOrders;
    if (!empty($passedVehicleOrders)) $ret['vehicle_orders'] = $passedVehicleOrders;

    $ret['msg'] = ($result === 2 ? '已通过 ' : '已驳回 ') . count($finalRecs) . ' 条审批单'
        . ($flowNext ? '，' . count($flowNext) . ' 条流转至下一节点' : '')
        . ($waitSign ? '，' . count($waitSign) . ' 条会签等待其他审批人' : '');
    _success($ret);
}

function approval_detail($ret) {
    $id = i('post.approval.id.int');
    if (!$id) _err('ID不能为空');

    $data = table('v_visitor_records')->where("id=$id")->find();
    if (!$data) _err('记录不存在');

    $ret['data'] = _approval_row($data);
    $logs = table('approval_logs')->where("visitor_record_id=$id")->order('id ASC')->select();
    $ret['logs'] = array_map('_approval_log_row', (array)$logs);
    
    $ret['passes'] = array_map('_release_row', (array)table('release_orders')->where("visitor_record_id=$id")->order('id ASC')->select());
    $ret['vehicle_passes'] = array_map('_vehicle_row', (array)table('vehicle_release_orders')->where("visitor_record_id=$id")->order('id ASC')->select());
    
    $flowVer = (int)($ret['data']['flow_version'] ?? 0);
    if ($flowVer > 0) {
        $curNode = (string)($ret['data']['current_node'] ?? '');
        $flow = _flow_by_version($flowVer);
        $ret['flow'] = [
            'version' => $flowVer,
            'current_node' => $curNode,
            'current_label' => $flow ? _flow_node_label($flow, $curNode) : $curNode,
        ];
    }
    $ret['msg'] = '获取成功';
    _success($ret);
}

function approval_log_list($ret) {
    $page = i('post.page');
    $current = isset($page['current']) ? (int)$page['current'] : 1;
    $pageSize = isset($page['pageSize']) ? (int)$page['pageSize'] : 30;
    if ($pageSize <= 0) $pageSize = 30;

    $db = table('approval_logs');
    $filter = i('post.filter.*');
    $sql = _parse_table_filter($filter);
    if ($sql['where']) $db = $db->where($sql['where']);
    if ($sql['order']) $db = $db->order($sql['order']);
    else $db = $db->order('id DESC');

    $result = $db->page($current, $pageSize);

    $rows = [];
    foreach ((array)$result['data'] as $item) {
        $row = _approval_log_row($item);
        
        $vr = table('visitor_records')->where("id=" . (int)$row['visitor_record_id'])->field('visitor_name,visitor_phone')->find();
        $row['visitor_name'] = $vr ? $vr['visitor_name'] : '';
        $row['visitor_phone'] = $vr ? $vr['visitor_phone'] : '';
        $rows[] = $row;
    }

    $ret['list'] = $rows;
    $ret['page'] = ['pageSize' => $pageSize, 'total' => $result['total']];
    _success($ret);
}

function approval_cc_set($ret) {
    $id = (int)i('post.approval.id.int');
    if ($id <= 0) _err('ID不能为空');

    $rec = table('visitor_records')->where("id=$id")->field('id')->find();
    if (!$rec) _err('审批单不存在');

    $raw = (string)i('post.approval.cc_admins.str', false, '');
    $ids = [];
    foreach (explode(',', $raw) as $v) {
        $v = (int)trim($v);
        if ($v > 0 && table('manage')->where("id=$v")->field('id')->find()) $ids[$v] = $v;
    }
    $cc = implode(',', array_values(array_unique($ids)));
    table('visitor_records')->where("id=$id")->update(['cc_admins' => $cc]);

    new_event([
        'event_name' => '抄送查看人设置',
        'mode' => 20,
        'visitor_id' => $id,
        'description' => "审批单 #{$id} 设置抄送查看人：{$cc}",
        '_data' => json_encode(['id' => $id, 'cc_admins' => $cc], JSON_UNESCAPED_UNICODE),
    ]);
    $ret['cc_admins'] = $cc;
    $ret['msg'] = '抄送查看人已保存';
    _success($ret);
}
