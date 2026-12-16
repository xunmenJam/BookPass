<?php

route('/open/audit_view', 'open_audit_view');
route('/open/audit_do', 'open_audit_do');
admin_route('/admin/audit_link', 'audit_link_gen');

function _audit_token($id, $createdTs, $adminId) {
    return md5(((int)$id) . ((int)$createdTs) . ((int)$adminId));
}

function _audit_current_admins($rec) {
    $flowVer = (int)($rec['flow_version'] ?? 0);
    $curNode = (string)($rec['current_node'] ?? '');
    if ($flowVer > 0 && $curNode !== '') {
        $flow = _flow_by_version($flowVer);
        if ($flow) {
            $nodes = (array)($flow['nodes'] ?? []);
            foreach ($nodes as $node) {
                $n = (array)$node;
                if ((string)($n['id'] ?? '') === $curNode) {
                    $data = (array)($n['data'] ?? []);
                    $admins = array_values(array_filter(array_map('intval', (array)($data['admins'] ?? []))));
                    if ($admins) return $admins;
                    break;
                }
            }
        }
    }
    $rows = table('manage')->field('id')->select();
    $all = [];
    foreach ((array)$rows as $m) {
        $m = $m instanceof ArrayObject ? $m->getArrayCopy() : (array)$m;
        if ((int)$m['id'] > 0) $all[] = (int)$m['id'];
    }
    return $all;
}

function _audit_view_admins($rec) {
    $admins = _audit_current_admins($rec);
    $cc = array_filter(array_map('intval', explode(',', (string)($rec['cc_admins'] ?? ''))));
    return array_values(array_unique(array_merge($admins, $cc)));
}

function _open_audit_auth($id, $token) {
    $id = (int)$id;
    $token = (string)$token;
    if ($id <= 0 || $token === '') _err('参数缺失');

    $rec = table('visitor_records')->where("id=$id")->find();
    if (!$rec) _err('审批单不存在');
    $rec = $rec instanceof ArrayObject ? $rec->getArrayCopy() : (array)$rec;

    foreach (_audit_current_admins($rec) as $aid) {
        if (_audit_token($id, $rec['created_ts'], $aid) === $token) {
            return [$rec, $aid, 'approver'];
        }
    }
    foreach (_audit_view_admins($rec) as $vid) {
        if (_audit_token($id, $rec['created_ts'], $vid) === $token) {
            return [$rec, $vid, 'viewer'];
        }
    }
    _err('审批链接无效或已失效');
}

function open_audit_view($ret) {
    [$rec, $adminId, $role] = _open_audit_auth(i('post.id.int'), i('post.token.str'));

    $_POST['approval']['id'] = (string)$rec['id'];
    
    $ret['auditor'] = _flow_admin_name($adminId);
    $ret['role'] = $role;
    if ($role === 'viewer') {
        new_event([
            'event_name' => '审批单查看（抄送）',
            'mode' => 20,
            'visitor_id' => (int)$rec['id'],
            'description' => "审批单 #{$rec['id']} 抄送查看人 {$ret['auditor']} 打开查看",
            '_data' => json_encode(['id' => (int)$rec['id'], 'viewer_id' => $adminId], JSON_UNESCAPED_UNICODE),
        ]);
    }
    approval_detail($ret);
}

function open_audit_do($ret) {
    [$rec, $adminId, $role] = _open_audit_auth(i('post.id.int'), i('post.token.str'));
    if ($role === 'viewer') _err('您是抄送查看人，仅可查看，无审批权限');

    if ((int)$rec['status'] !== APPROVAL_STATUS_PENDING) _err('该审批单已被处理');
    $_POST['approval']['id'] = (string)$rec['id'];

    $ret['auth_user'] = ['id' => $adminId];
    approval_audit($ret);
}

function audit_link_gen($ret) {
    $id = (int)i('post.id.int');
    if ($id <= 0) _err('ID不能为空');

    $rec = table('visitor_records')->where("id=$id")->find();
    if (!$rec) _err('审批单不存在');
    $rec = $rec instanceof ArrayObject ? $rec->getArrayCopy() : (array)$rec;

    $scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
    $base = $scheme . '://' . ($_SERVER['HTTP_HOST'] ?? 'localhost');

    $mk = function ($aid) use ($base, $id, $rec) {
        $token = _audit_token($id, $rec['created_ts'], $aid);
        return [
            'admin_id' => (string)$aid,
            'admin_name' => _flow_admin_name($aid),
            'token' => $token,
            'url' => $base . '/audit.html?id=' . $id . '&token=' . $token,
        ];
    };
    $ret['links'] = array_map($mk, _audit_current_admins($rec));          
    $cc = array_filter(array_map('intval', explode(',', (string)($rec['cc_admins'] ?? ''))));
    $ret['view_links'] = array_map($mk, array_values($cc));               
    $ret['msg'] = '生成成功';
    _success($ret);
}
