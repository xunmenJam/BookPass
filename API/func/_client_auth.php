<?php

route('/client/env_check', 'client_env_check');
route('/client/sms_send', 'client_sms_send');
route('/client/register', 'client_register');
route('/client/login', 'client_login');
route('/client/openid_login', 'client_openid_login');
route('/client/logout', 'client_logout');
client_route('/client/user_info', 'client_user_info');

define('SMS_TEST_MODE', true);

function _sms_key(string $phone) : string {
    return md5('sms_' . $phone);
}

function _sms_deliver(string $phone, string $code) : array {
    if (SMS_TEST_MODE) {
        return ['test_code' => $code];
    }
    
    return [];
}

function client_sms_send($ret) {
    $phone = i('post.phone');
    if (!preg_match('/^1\d{10}$/', $phone)) _err('请输入正确的手机号');

    $key = _sms_key($phone);
    $now = time();
    $old = table('_session')->where(['token' => $key])->find();
    if ($old) {
        $carry = json_decode($old['carry'], true);
        if (is_array($carry) && (int)($carry['resend_until'] ?? 0) > $now && (int)$old['expired'] > $now) {
            _err('发送过于频繁，请 ' . ((int)$carry['resend_until'] - $now + 1) . ' 秒后再试');
        }
    }

    $code = (string)rand(100000, 999999);
    table('_session')->where(['token' => $key])->delete();
    table('_session')->insert([
        'token'   => $key,
        'expired' => $now + 300, 
        'carry'   => json_encode([
            'type'         => 'sms',
            'phone'        => $phone,
            'code'         => $code,
            'resend_until' => $now + 60,
        ]),
    ]);

    $extra = _sms_deliver($phone, $code);
    $ret['msg'] = '验证码已发送';
    $ret['data'] = $extra;
    _success($ret);
}

function _sms_verify(string $phone, string $code) : bool {
    if (!preg_match('/^\d{6}$/', $code)) return false;
    $row = table('_session')->where(['token' => _sms_key($phone)])->find();
    if (!$row || (int)$row['expired'] < time()) return false;
    $carry = json_decode($row['carry'], true);
    if (!is_array($carry) || ($carry['code'] ?? '') !== $code) return false;
    table('_session')->where(['token' => _sms_key($phone)])->delete();
    return true;
}

function _visitor_issue_token(array $user) : array {
    $token = md5($user['id'] . time() . rand(1000, 9999));
    table('_session')->insert([
        'token'   => $token,
        'expired' => time() + 604800, 
        'carry'   => json_encode([
            'vuid'  => (int)$user['id'],
            'type'  => 'visitor',
            'name'  => $user['name'],
            'phone' => $user['phone'],
        ]),
    ]);
    table('visitor_users')->where(['id' => $user['id']])->update(['last_login_ts' => time()]);
    return [$token, _visitor_clean($user)];
}

function _visitor_clean(array $user) : array {
    return [
        'id'          => (int)$user['id'],
        'name'        => i('html_d', $user['name'] ?? ''),
        'phone'       => (string)($user['phone'] ?? ''),
        'openid_type' => (int)($user['openid_type'] ?? 0),
        'has_password'=> !empty($user['password']),
    ];
}

function client_env_check($ret) {
    $ua = strtolower($_SERVER['HTTP_USER_AGENT'] ?? '');
    $env = 'unknown';
    if (strpos($ua, 'micromessenger') !== false) {
        $env = 'wechat';
    } elseif (strpos($ua, 'alipayclient') !== false) {
        $env = 'alipay';
    }
    $ret['msg'] = '获取成功';
    $ret['data'] = [
        'env'       => $env,
        'is_wechat' => $env === 'wechat',
        'is_alipay' => $env === 'alipay',
    ];
    _success($ret);
}

function client_register($ret) {
    $phone = i('post.phone');
    $code = (string)i('post.code.str'); 
    $password = (string)i('post.password.str');

    if (!preg_match('/^1\d{10}$/', $phone)) _err('请输入正确的手机号');
    if (!_sms_verify($phone, $code)) _err('验证码错误或已过期');
    if (strlen($password) < 6) _err('密码至少6位');

    $row = table('visitor_users')->where(['phone' => $phone])->find();
    if ($row) {
        
        $user = $row instanceof ArrayObject ? $row->getArrayCopy() : (array)$row;
        list($token, $out) = _visitor_issue_token($user);
        $ret['msg'] = '该手机号已注册，已直接登录';
    } else {
        table('visitor_users')->insert([
            
            'openid_type' => 0,
            'phone'       => $phone,
            'password'    => md5($password),
            'name'        => '访客' . substr($phone, -4),
            'created_ts'  => time(),
        ]);
        $user = table('visitor_users')->where(['phone' => $phone])->find();
        $user = $user instanceof ArrayObject ? $user->getArrayCopy() : (array)$user;
        list($token, $out) = _visitor_issue_token($user);
        $ret['msg'] = '注册成功';
    }

    $ret['token'] = $token;
    $ret['data'] = $out;
    _success($ret);
}

function client_login($ret) {
    $phone = i('post.phone');
    $code = (string)i('post.code.str'); 
    $password = (string)i('post.password.str');

    if (empty($phone)) _err('请输入手机号');

    $user = table('visitor_users')->where(['phone' => $phone])->find();
    $user = $user instanceof ArrayObject ? $user->getArrayCopy() : (array)$user;

    if ($code !== '') {
        
        if (!_sms_verify($phone, $code)) _err('验证码错误或已过期');
        if (!$user) _err('该手机号未注册');
    } else {
        
        if (empty($password)) _err('请输入密码或验证码');
        if (!$user || $user['password'] === '' || $user['password'] !== md5($password)) {
            _err('手机号或密码错误');
        }
    }

    list($token, $out) = _visitor_issue_token($user);

    $ret['msg'] = '登录成功';
    $ret['token'] = $token;
    $ret['data'] = $out;
    _success($ret);
}

function client_openid_login($ret) {
    $openid = i('post.openid');
    $openidType = (int)i('post.openid_type.int', false, 0);
    $name = i('post.name.str', false, '');

    if (empty($openid)) _err('缺少 openid');
    if (!in_array($openidType, [1, 2])) _err('openid_type 仅支持 1=微信 2=支付宝');
    if (strlen($openid) > 64) _err('openid 非法');

    $user = table('visitor_users')->where(['openid' => $openid])->find();
    if (!$user) {
        
        $defaultName = $name !== '' ? $name : ($openidType === 1 ? '微信用户' : '支付宝用户');
        table('visitor_users')->insert([
            'openid'      => $openid,
            'openid_type' => $openidType,
            'phone'       => '',
            'password'    => '',
            'name'        => $defaultName,
            'created_ts'  => time(),
        ]);
        $user = table('visitor_users')->where(['openid' => $openid])->find();
        $ret['msg'] = '登录成功（已自动创建账号）';
    } else {
        $ret['msg'] = '登录成功';
    }

    $user = $user instanceof ArrayObject ? $user->getArrayCopy() : (array)$user;
    list($token, $out) = _visitor_issue_token($user);

    $ret['token'] = $token;
    $ret['data'] = $out;
    _success($ret);
}

function client_user_info($ret) {
    $auth = $ret['auth_user'] ?? [];
    $vuid = (int)($auth['vuid'] ?? 0);
    if ($vuid <= 0) _err(['code' => -234, 'msg' => '请先登录']);

    $user = table('visitor_users')->where(['id' => $vuid])->find();
    if (!$user) _err(['code' => -234, 'msg' => '用户不存在，请重新登录']);

    $user = $user instanceof ArrayObject ? $user->getArrayCopy() : (array)$user;
    $ret['msg'] = '获取成功';
    $ret['data'] = _visitor_clean($user);
    _success($ret);
}

function client_logout($ret) {
    $token = i('post.token');
    if (!empty($token)) {
        table('_session')->where(['token' => $token])->delete();
    }
    $ret['msg'] = '已退出登录';
    $ret['data'] = ['ok' => true];
    _success($ret);
}

function device_is_authorized($sn) {
    if (empty($sn)) return false;
    $device = table('devices')->where(['device_sn' => $sn])->find();
    if (!$device || (int)$device['status'] !== 1) return false;
    return $device;
}

function client_route(string $uri, string $method){
    static $registered = [];

    if (isset($registered[$uri])) {
        return;
    }
    $registered[$uri] = true;

    route($uri, function($ret) use ($method){
        $ret = client_is_login($ret);
        call_user_func($method, $ret);
    });
}

function client_is_login($ret) {
    $token = i('post.token');
    if (empty($token)) _err(['code' => -234, 'msg' => '请先登录']);
    $session = table('_session')->where(['token' => $token])->find();
    if (!$session) _err(['code' => -234, 'msg' => '登录过期，请重新登录']);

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

    $auth_user = json_decode($session['carry'], true);
    if (!$auth_user) _err(['code' => -234, 'msg' => '身份验证失败：用户不存在']);
    
    if (!empty($auth_user['uid'])) {
        $u = table('users')->where(['id' => $auth_user['uid']])->field('status')->find();
        if ($u && (int)$u['status'] === 1) {
            table('_session')->where(['id' => $session['id']])->delete();
            _err(['code' => -234, 'msg' => '账号已停用，请联系管理员']);
        }
    }
    $ret['auth_user'] = $auth_user;
    return $ret;
}
