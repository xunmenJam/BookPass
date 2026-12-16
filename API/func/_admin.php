<?php

route('/admin_login', 'admin_login');
route('/admin/auto_login', 'admin_auto_login');
admin_route('/admin/change_password', 'admin_change_password');
admin_route('/admin_logout', 'admin_logout');
admin_route('/admin_detail', 'admin_detail');
admin_route('/admin/manage_list', 'manage_list');
admin_route('/admin/manage_add', 'manage_add');
admin_route('/admin/manage_edit', 'manage_edit');
admin_route('/admin/manage_del', 'manage_del');




const ADMIN_VALIDATE_CHANGE_PASSWORD_CONFIG = [
    'uid' => ['type' => 'int', 'required' => true, 'name' => '用户ID'],
    'old_password' => ['type' => 'str', 'required' => true, 'name' => '旧密码'],
    'new_password' => ['type' => 'str', 'required' => true, 'name' => '新密码']
];


const MANAGE_VALIDATE_ADD_CONFIG = [
    'loginid'    => ['type' => 'str', 'required' => true,  'name' => '登录账号'],
    'loginpass'  => ['type' => 'str', 'required' => true,  'name' => '登录密码'],
    'rem'        => ['type' => 'str', 'required' => false, 'name' => '备注', 'default' => ''],
    
];
const MANAGE_VALIDATE_EDIT_CONFIG = [
    'id'         => ['type' => 'int', 'required' => true,  'name' => 'ID'],
    'loginid'    => ['type' => 'str', 'required' => false, 'name' => '登录账号'],
    'loginpass'  => ['type' => 'str', 'required' => false, 'name' => '登录密码'],
    'rem'        => ['type' => 'str', 'required' => false, 'name' => '备注'],
    
];


function admin_route(string $uri, string $method){
    static $registered = [];
    
    if (isset($registered[$uri])) {
        return;
    }
    $registered[$uri] = true;
    
    route($uri, function($ret) use ($method){
        $ret = admin_is_login($ret);
        call_user_func($method, $ret);
    });
}

function admin_login($ret) {
    global $fatso;

    $ip = $fatso['base']->get_client_ip();
    $cache_key = 'login_fail_' . md5($ip);
    
    $fail_count = cache($cache_key);
    if ($fail_count !== false && $fail_count >= 10) 
        _err('登陆失败次数过多,IP已被锁定,请1小时后再试');

    if(!check_captcha()) _err('验证码错误');

    $username = i('post.username');
    $password = i('post.password.str');
    
    if (empty($username) || empty($password)) _err('请输入用户名和密码');

    $admin = table('manage')->where(['loginid' => $username])->find();

    if (!$admin || $admin['loginpass'] !== $password) {
        $new_count = ($fail_count === false) ? 1 : $fail_count + 1;
        cache($cache_key, $new_count, 3600);
        $remaining = 10 - $new_count;
        _err("账号或密码错误。还剩 {$remaining} 次尝试机会。");
    }

    cache($cache_key, null); 

    
    $perm = json_decode(is_string($admin['permission']) ? $admin['permission'] : '[]', true);
    if (is_array($perm) && $perm !== [] && !in_array(101, $perm, true)) {
        _err('该账号没有后台登录权限，请联系管理员');
    }

    
    $token = md5($admin['id'] . time() . rand(1000, 9999));
    $remember = i('post.remember.str');
    $expire_time = ($remember === 'true') ? time() + 604800 : time() + 7200; 

    
    $session_data = [
        'token'   => $token,
        'expired' => $expire_time,
        'carry'   => json_encode([
            'uid'  => $admin['id'],
            'name' => $admin['loginid'],
            'perm' => $admin['permission']
        ])
    ];
    table('_session')->insert($session_data);

    
	
    $admin = $admin instanceof ArrayObject ? $admin->getArrayCopy() : $admin;
    unset($admin['loginpass'], $admin['permission']);

    
    new_event([
        'event_name' => '管理员登录',
        'mode' => 0,
        'description' => "管理员 {$username} 登录成功",
        '_data' => json_encode(['uid' => $admin['id'], 'name' => $username]),
    ]);

    $ret['msg']  = '登陆成功';
    $ret['token'] = $token;
    $ret['data'] = $admin;
    _success($ret);
}


function admin_change_password($ret) {
    $data = _validate_data('post', ADMIN_VALIDATE_CHANGE_PASSWORD_CONFIG, false);
    if (is_string($data)) _err($data);

    if (strlen($data['new_password']) < 6) _err('新密码长度不能少于6位');

    $admin = table('manage')->where("id={$data['uid']}")->find();
    if (!$admin) _err('用户不存在');

    if ($admin['loginpass'] !== $data['old_password']) _err('旧密码不正确');

    table('manage')->where("id={$data['uid']}")->update(['loginpass' => $data['new_password']]);

    
    new_event([
        'event_name' => '管理员修改密码',
        'mode' => 0,
        'description' => "管理员 {$admin['loginid']}(UID:{$data['uid']}) 修改了登录密码",
        '_data' => json_encode(['uid' => $data['uid'], 'name' => $admin['loginid']]),
    ]);

    $ret['msg'] = '密码修改成功';
    _success($ret);
}

function admin_logout($ret) {
    $token = i('post.token.str');
    if (!$token) $token = i('get.token.str');
    if (empty($token)) _err('Token参数缺失');

    $db = table('_session');
    $record = $db->where(['token' => $token])->find();

    if ($record) {
        $carry = json_decode($record['carry'], true);
        $adminName = $carry['name'] ?? '未知管理员';

        table('_session')->where(['token' => $token])->delete();

        
        new_event([
            'event_name' => '管理员登出',
            'mode' => 0,
            'description' => "管理员 {$adminName} 退出登录",
            '_data' => json_encode(['name' => $adminName, 'token' => $token]),
        ]);

        $ret['msg'] = '退出成功';
        _success($ret);
    } else {
        _err('无效的Token');
    }
}

function check_admin_login($ret) {
    $ret = admin_is_login($ret);
    _success($ret);
}

function admin_is_login($ret) {
    $token = i('post.token.str');
    $uid = i('post.uid.str');

    if (empty($token) || empty($uid)) {
        _err(['code' => -234, 'msg' => '身份验证失败：缺少 Token 或 用户ID']);
    }

    $session = table('_session')->where(['token' => $token])->find();
    if (!$session) _err(['code' => -234, 'msg' => '身份验证失败：无效的 Token']);

    $now = time();
    if ((int)$session['expired'] < $now) {
        table('_session')->where(['id' => $session['id']])->delete();
        _err(['code' => -234, 'msg' => '身份验证失败：Token 已过期，请重新登陆']);
    }

    if ($session['expired'] - $now < 3600) {
        table('_session')
            ->where(['id' => $session['id']])
            ->update(['expired' => $now + 7200]);
    }
    
    $auth_user = table('manage')->where(['id' => $uid])->find();
    if (!$auth_user) _err(['code' => -234, 'msg' => '身份验证失败：用户不存在']);
    
    $auth_user = json_decode(json_encode($auth_user), true);
    unset($auth_user['loginpass']); 

    $ret['auth_user'] = $auth_user;
    return $ret;
}

function admin_auto_login($ret) {
    $ret['msg'] = '登录成功';
    _success($ret);
}


function admin_detail($ret) {
    $id = i('post.admin.id.int');
    _data_detail(table('manage'), $ret, $id, false);
}


function manage_list($ret) {
    $page = i('post.page');
    $current = isset($page['current']) ? (int)$page['current'] : 1;
    $pageSize = isset($page['pageSize']) ? (int)$page['pageSize'] : 30;
    if ($pageSize <= 0) $pageSize = 30;

    $db = table('manage');

    $filter = i('post.filter.*');
    $sql = _parse_table_filter($filter);
    if ($sql['where']) $db = $db->where($sql['where']);
    if ($sql['order']) $db = $db->order($sql['order']);

    $result = $db->page($current, $pageSize);

    $ret['list'] = $result['data'];
    $ret['page'] = ['pageSize' => $pageSize, 'total' => $result['total']];
    _success($ret);
}


function manage_add($ret) {
    $data = _validate_data('manage', MANAGE_VALIDATE_ADD_CONFIG, false);
    if (is_string($data)) _err($data);

    
    $perm = i('post.manage.permission');
    $data['permission'] = json_encode(array_values(is_array($perm) ? $perm : []), JSON_UNESCAPED_UNICODE);

    
    $exist = table('manage')->where(['loginid' => $data['loginid']])->find('id');
    if ($exist) _err('登录账号已存在');

    $id = table('manage')->insert($data);
    if (!$id) _err('管理员新增失败');

    
    new_event([
        'event_name' => '管理员新增',
        'mode' => 40,
        'description' => "新增管理员账号 {$data['loginid']}(UID:{$id})",
        '_data' => json_encode(['uid' => $id, 'loginid' => $data['loginid']]),
    ]);

    $ret['msg'] = '管理员新增成功';
    $ret['data'] = ['id' => $id];
    _success($ret);
}


function manage_edit($ret) {
    $data = _validate_data('manage', MANAGE_VALIDATE_EDIT_CONFIG, true);
    if (is_string($data)) _err($data);

    
    $perm = i('post.manage.permission');
    if (is_array($perm)) {
        $data['permission'] = json_encode(array_values($perm), JSON_UNESCAPED_UNICODE);
    }

    $id = $data['id'];
    unset($data['id']);

    
    $exist = table('manage')->where(['id' => $id])->find('id');
    if (!$exist) _err('管理员不存在');

    
    if (!empty($data['loginid'])) {
        $dup = table('manage')->where("loginid='{$data['loginid']}' AND id<>{$id}")->find('id');
        if ($dup) _err('登录账号已存在');
    }

    table('manage')->where(['id' => $id])->update($data);

    
    new_event([
        'event_name' => '管理员编辑',
        'mode' => 40,
        'description' => "修改管理员账号信息 UID:{$id}",
        '_data' => json_encode(['uid' => $id, 'fields' => array_keys($data)]),
    ]);

    $ret['msg'] = '管理员信息更新成功';
    _success($ret);
}


function manage_del($ret) {
    $idStr = i('post.manage.id.str');
    if (!$idStr) _err('参数 ID 缺失');

    $ids = array_filter(array_map('intval', explode(',', $idStr)));
    if (empty($ids)) _err('参数 ID 无效');

    
    $authUser = isset($ret['auth_user']) ? $ret['auth_user'] : [];
    if (!empty($authUser['id']) && in_array((int)$authUser['id'], $ids)) _err('不能删除当前登录账号');

    $idList = implode(',', $ids);
    table('manage')->where("id IN ($idList)")->delete();

    
    new_event([
        'event_name' => '管理员删除',
        'mode' => 40,
        'description' => "删除管理员账号 ID:{$idList}",
        '_data' => json_encode(['ids' => array_values($ids)]),
    ]);

    $ret['msg'] = '管理员删除成功';
    _success($ret);
}