<?php

admin_route('/admin/dashboard_stats', 'admin_dashboard_stats');
admin_route('/admin/system_config_get', 'admin_system_config_get');
admin_route('/admin/system_config_save', 'admin_system_config_save');
admin_route('/admin/push_list', 'push_list');
admin_route('/admin/push_add', 'push_add');
admin_route('/admin/push_edit', 'push_edit');
admin_route('/admin/push_del', 'push_del');
admin_route('/admin/api_list', 'api_key_list');
admin_route('/admin/api_add', 'api_key_add');
admin_route('/admin/api_edit', 'api_key_edit');
admin_route('/admin/api_del', 'api_key_del');
admin_route('/admin/sys_info', 'admin_sys_info');
admin_route('/admin/upload_image', 'admin_upload_image');




function admin_dashboard_stats($ret) {
    $todayStart = strtotime(date('Y-m-d'));
    $todayEnd = $todayStart + 86400;
    $now = time();

    $ret['data'] = [
        'emp_count' => emp_query(0)->count(),                               
        'visitor_count' => table('visitor_records')->where("resv_visit_ts>=$todayStart AND resv_visit_ts<$todayEnd")->count(),   
        'pending_entry' => table('visitor_records')->where("resv_visit_ts>=$todayStart AND resv_visit_ts<$todayEnd AND (entry_ts IS NULL OR entry_ts=0)")->count(), 
        'waiting_leave' => table('visitor_records')->where("entry_ts>0 AND (exit_ts IS NULL OR exit_ts=0)")->count(),            
        'total_visitors' => table('visitor_records')->where("status>=1")->count(),  
        'pending_audit' => table('visitor_records')->where("status=0")->count(),    
        'overdue_no_entry' => table('visitor_records')->where("status=1 AND resv_visit_ts<$now")->count(), 
        'overdue_no_exit' => table('visitor_records')->where("status=2 AND resv_depart_ts>0 AND resv_depart_ts<$now")->count(), 
    ];
    _success($ret);
}




const SYS_CONFIG_KEYS = [
    'company_name', 'company_logo', 'h5_bg_image', 'resource_domain', 'upload_method',
    'id_types', 'visit_reason_enabled',
    'verify_qrcode_enabled', 'verify_idcard_enabled', 'verify_face_enabled', 'verify_method',
    'verify_repeat_entry',
    'community_gitee', 'community_github', 'community_official',
];


function admin_system_config_get($ret) {
    $out = [];
    foreach (SYS_CONFIG_KEYS as $key) {
        $row = table('_config')->where(['vkey' => $key])->find();
        if ($key === 'verify_repeat_entry' && (!$row || (string)$row['vconfig'] === '')) {
            $out[$key] = '1';
        } else {
            $out[$key] = $row ? (string)$row['vconfig'] : '';
        }
    }
    $ret['data'] = $out;
    _success($ret);
}


function admin_system_config_save($ret) {
    global $fatso;

    
    $configStr = i('post.config');
    if (!$configStr) _err('缺少 config 参数');
    $config = json_decode($configStr, true);
    if (!is_array($config)) _err('config 格式错误');

    $saved = 0;
    foreach ($config as $key => $val) {
        if (!in_array($key, SYS_CONFIG_KEYS)) continue;
        $val = (string)$val;
        $row = table('_config')->where(['vkey' => $key])->find();
        if ($row) {
            $row = $row instanceof ArrayObject ? $row->getArrayCopy() : $row;
            if ((string)$row['vconfig'] !== $val) {
                table('_config')->where(['vkey' => $key])->update(['vconfig' => $val]);
                $saved++;
            }
        } else {
            table('_config')->insert(['vkey' => $key, 'vconfig' => $val]);
            $saved++;
        }
    }

    new_event(['mode' => 0, 'event_name' => '系统配置保存', 'description' => "更新 {$saved} 项系统配置"]);
    $ret['saved'] = $saved;
    _success($ret);
}



const PUSH_VALIDATE_ADD_CONFIG = [
    'push_name' => ['type' => 'str', 'required' => true,  'name' => '投递名称'],
    'push_url'  => ['type' => 'str', 'required' => true,  'name' => '投递URL'],
    'event_ids' => ['type' => 'str', 'required' => false, 'name' => '投递的事件ID(JSON数组文本)', 'default' => '[]'],
    'status'    => ['type' => 'int', 'required' => false, 'name' => '状态(0停用/1启用)', 'default' => 1],
];

const PUSH_VALIDATE_EDIT_CONFIG = [
    'id'        => ['type' => 'int', 'required' => true,  'name' => 'ID'],
    'push_name' => ['type' => 'str', 'required' => false, 'name' => '投递名称'],
    'push_url'  => ['type' => 'str', 'required' => false, 'name' => '投递URL'],
    'event_ids' => ['type' => 'str', 'required' => false, 'name' => '投递的事件ID(JSON数组文本)'],
    'status'    => ['type' => 'int', 'required' => false, 'name' => '状态(0停用/1启用)'],
];

function _push_row($item) {
    $row = $item instanceof ArrayObject ? $item->getArrayCopy() : (array)$item;
    $row['id'] = (int)$row['id'];
    $row['status'] = (int)$row['status'];
    $row['created_ts'] = (int)$row['created_ts'];
    $row['event_ids'] = $row['event_ids'] ?? '[]';
    return $row;
}

function push_list($ret) {
    $page = i('post.page');
    $current = isset($page['current']) ? (int)$page['current'] : 1;
    $pageSize = isset($page['pageSize']) ? (int)$page['pageSize'] : 30;
    if ($pageSize <= 0) $pageSize = 30;

    $db = table('event_push');
    $filter = i('post.filter.*');
    $sql = _parse_table_filter($filter);
    if ($sql['where']) $db = $db->where($sql['where']);
    if ($sql['order']) $db = $db->order($sql['order']);
    else $db = $db->order('id DESC');

    $result = $db->page($current, $pageSize);
    $ret['list'] = array_map('_push_row', (array)$result['data']);
    $ret['page'] = ['pageSize' => $pageSize, 'total' => $result['total']];
    _success($ret);
}

function push_add($ret) {
    $data = _validate_data('event_push', PUSH_VALIDATE_ADD_CONFIG, false);
    if (is_string($data)) _err($data);
    $id = table('event_push')->insert($data);
    new_event(['mode' => 0, 'event_name' => '投递配置新增', 'description' => "新增投递配置 #{$id}"]);
    $ret['id'] = $id;
    _success($ret);
}

function push_edit($ret) {
    $data = _validate_data('event_push', PUSH_VALIDATE_EDIT_CONFIG, true);
    if (is_string($data)) _err($data);
    $id = (int)$data['id'];
    unset($data['id']);
    if (!table('event_push')->where(['id' => $id])->find()) _err('投递配置不存在');
    table('event_push')->where(['id' => $id])->update($data);
    new_event(['mode' => 0, 'event_name' => '投递配置修改', 'description' => "修改投递配置 #{$id}"]);
    _success($ret);
}

function push_del($ret) {
    $idStr = i('post.ids.str');
    $ids = array_values(array_filter(array_map('intval', explode(',', (string)$idStr))));
    if (!$ids) _err('请选择要删除的配置');
    table('event_push')->where('id in (' . implode(',', $ids) . ')')->delete();
    new_event(['mode' => 0, 'event_name' => '投递配置删除', 'description' => '删除投递配置 #' . implode(',', $ids)]);
    _success($ret);
}



const API_KEY_VALIDATE_ADD_CONFIG = [
    'api_name'    => ['type' => 'str', 'required' => true,  'name' => '密钥名称'],
    'api_key'     => ['type' => 'str', 'required' => true,  'name' => 'API密钥'],
    'power'       => ['type' => 'str', 'required' => false, 'name' => '权限(JSON数组文本)', 'default' => '[]'],
    'ip_whitelist'=> ['type' => 'str', 'required' => false, 'name' => 'IP白名单(逗号分隔)', 'default' => ''],
    'start_ts'    => ['type' => 'int', 'required' => false, 'name' => '生效时间戳', 'default' => 0],
    'end_ts'      => ['type' => 'int', 'required' => false, 'name' => '失效时间戳', 'default' => 0],
    'status'      => ['type' => 'int', 'required' => false, 'name' => '状态(0停用/1启用)', 'default' => 1],
    'device_sn'   => ['type' => 'str', 'required' => false, 'name' => '绑定设备SN', 'default' => ''],
];

const API_KEY_VALIDATE_EDIT_CONFIG = [
    'id'          => ['type' => 'int', 'required' => true,  'name' => 'ID'],
    'api_name'    => ['type' => 'str', 'required' => false, 'name' => '密钥名称'],
    'api_key'     => ['type' => 'str', 'required' => false, 'name' => 'API密钥'],
    'power'       => ['type' => 'str', 'required' => false, 'name' => '权限(JSON数组文本)'],
    'ip_whitelist'=> ['type' => 'str', 'required' => false, 'name' => 'IP白名单(逗号分隔)'],
    'start_ts'    => ['type' => 'int', 'required' => false, 'name' => '生效时间戳'],
    'end_ts'      => ['type' => 'int', 'required' => false, 'name' => '失效时间戳'],
    'status'      => ['type' => 'int', 'required' => false, 'name' => '状态(0停用/1启用)'],
];

function _api_key_row($item) {
    $row = $item instanceof ArrayObject ? $item->getArrayCopy() : (array)$item;
    foreach (['id', 'status', 'start_ts', 'end_ts', 'created_ts'] as $k) $row[$k] = (int)$row[$k];
    return $row;
}

function api_key_list($ret) {
    $page = i('post.page');
    $current = isset($page['current']) ? (int)$page['current'] : 1;
    $pageSize = isset($page['pageSize']) ? (int)$page['pageSize'] : 30;
    if ($pageSize <= 0) $pageSize = 30;

    $db = table('api_auth');
    $filter = i('post.filter.*');
    $sql = _parse_table_filter($filter);
    if ($sql['where']) $db = $db->where($sql['where']);
    if ($sql['order']) $db = $db->order($sql['order']);
    else $db = $db->order('id DESC');

    $result = $db->page($current, $pageSize);
    $ret['list'] = array_map('_api_key_row', (array)$result['data']);
    $ret['page'] = ['pageSize' => $pageSize, 'total' => $result['total']];
    _success($ret);
}

function api_key_add($ret) {
    $data = _validate_data('api_auth', API_KEY_VALIDATE_ADD_CONFIG, false);
    if (is_string($data)) _err($data);
    $key = (string)$data['api_key'];
    if (table('api_auth')->where(['api_key' => $key])->find()) _err('API密钥已存在');
    $id = table('api_auth')->insert($data);
    new_event(['mode' => 0, 'event_name' => 'API密钥新增', 'description' => "新增密钥 [{$data['api_name']}]"]);
    $ret['id'] = $id;
    _success($ret);
}

function api_key_edit($ret) {
    $data = _validate_data('api_auth', API_KEY_VALIDATE_EDIT_CONFIG, true);
    if (is_string($data)) _err($data);
    $id = (int)$data['id'];
    unset($data['id']);
    $row = table('api_auth')->where(['id' => $id])->find();
    if (!$row) _err('密钥不存在');
    $row = $row instanceof ArrayObject ? $row->getArrayCopy() : $row;
    if (isset($data['api_key']) && $data['api_key'] !== '' && $data['api_key'] !== $row['api_key']) {
        if (table('api_auth')->where(['api_key' => $data['api_key']])->find()) _err('API密钥已存在');
    }
    table('api_auth')->where(['id' => $id])->update($data);
    new_event(['mode' => 0, 'event_name' => 'API密钥修改', 'description' => "修改密钥 #{$id}"]);
    _success($ret);
}

function api_key_del($ret) {
    $idStr = i('post.ids.str');
    $ids = array_values(array_filter(array_map('intval', explode(',', (string)$idStr))));
    if (!$ids) _err('请选择要删除的密钥');
    table('api_auth')->where('id in (' . implode(',', $ids) . ')')->delete();
    new_event(['mode' => 0, 'event_name' => 'API密钥删除', 'description' => '删除密钥 #' . implode(',', $ids)]);
    _success($ret);
}




function admin_upload_image($ret) {
    global $fatso;

    if (empty($_FILES['file']) || !is_uploaded_file($_FILES['file']['tmp_name'])) {
        _err('未收到上传文件');
    }
    $file = $_FILES['file'];
    if ($file['error'] !== UPLOAD_ERR_OK) _err('上传失败（错误码 ' . $file['error'] . '）');
    if ($file['size'] > 5 * 1024 * 1024) _err('图片不能超过 5MB');

    $allow = ['jpg', 'jpeg', 'png', 'gif', 'webp'];
    $ext = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
    if (!in_array($ext, $allow)) _err('仅支持 ' . implode('/', $allow) . ' 格式');

    $dir = ROOT . 'upload/temp/';
    if (!is_dir($dir)) mkdir($dir, 0755, true);
    $name = md5(uniqid('', true)) . '.' . $ext;
    if (!move_uploaded_file($file['tmp_name'], $dir . $name)) _err('保存文件失败');

    
    $domainRow = table('_config')->where(['vkey' => 'resource_domain'])->find();
    $domain = $domainRow ? trim((string)$domainRow['vconfig']) : '';
    if ($domain === '') {
        $isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off');
        $domain = ($isHttps ? 'https://' : 'http://') . ($_SERVER['HTTP_HOST'] ?? '');
    }

    $ret['url'] = rtrim($domain, '/') . '/upload/temp/' . $name;
    _success($ret);
}




function admin_sys_info($ret) {
    global $fatso;
    $companyRow = table('_config')->where(['vkey' => 'company_name'])->find();
    $dbVersion = isset($fatso['DB']) ? (string)$fatso['DB']->server_info : '';

    $ret['data'] = [
        'product' => '预约通 BookPass',
        'code' => 'YYT',
        'version' => '1.0.0',
        'php_version' => PHP_VERSION,
        'mysql_version' => $dbVersion,
        'server_time' => time(),
        'company_name' => $companyRow ? (string)$companyRow['vconfig'] : '',
    ];
    _success($ret);
}