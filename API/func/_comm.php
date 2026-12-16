<?php

function _set_debug($ret){
    global $logs;
    if ($ret['code'] == 0) $ret['code'] = 1;
    if (isset($_GET['test']) && $_GET['test'] == 'true') {
        $ret['get'] = $_GET;
        $ret['post'] = $_POST;
        $ret['logs'] = $logs;
    }
    return $ret;
}

function _success($ret) {
    $ret = _convert_image_url($ret);
    if( is_string($ret)) _son([ 'code' => 1, 'msg' => $ret]);
    else {
        if(!isset($ret['code'])) $ret['code'] = 1;
        if(!isset($ret['msg'])) $ret['msg'] = '成功';
        
        if (isset($ret['data']) && is_array($ret['data'])) {
            $ret['data'] = inAll($ret['data'], 'html_d');
        }
        _son($ret);
    }
}

function _err($message) {
    if (is_string($message)) {
        _son([ 'code' => -1, 'msg' => $message]);
    } else {
        $ret = is_array($message) ? $message : [];
        $ret['code'] = $ret['code'] ?? -1;
        $ret['msg'] = $ret['msg'] ?? '操作失败';
        _son($ret);
    }
}

function _son($ret) {
    $ret['timestamp'] = time();
    $ret = _set_debug($ret);
    $json = json_encode($ret);
    echo $json;
    exit();
}

function emp_query($status = null) {
    $db = table('v_users')->where('user_type = 1');
    if ($status !== null) $db = $db->where('status=' . (int)$status);
    return $db;
}

function _upsert_profile($userId, array $data) {
    $userId = (int)$userId;
    if ($userId <= 0 || empty($data)) return;
    $now = time();
    $existing = table('user_profiles')->where("user_id={$userId}")->find();
    if ($existing) {
        $data['updated_ts'] = $now;
        table('user_profiles')->where("user_id={$userId}")->update($data);
    } else {
        $data['user_id'] = $userId;
        $data['created_ts'] = $now;
        $data['updated_ts'] = $now;
        table('user_profiles')->insert($data);
    }
}

function _validate_data($postName, $config, $is_edit = false) {
    $data = [];

    $is_mobile = function ($val) {
        return preg_match('/^1[3-9]\d{9}$/', $val);
    };

    foreach ($config as $field => $rule) {
        
        $input_key = $postName ? "post.{$postName}.{$field}.{$rule['type']}" : "post.{$field}.{$rule['type']}";

        $default = isset($rule['default']) ? $rule['default'] : false;

        $val = i($input_key, false, $default);

        if ($rule['required'] && (is_null($val) || $val === '' || $val === false)) {
            return "{$rule['name']} 不能为空";
        }

        if ($val === "" || $val === false) {
            continue;
        }

        if ($field === 'mobile' && !empty($val)) {
            if (!$is_mobile($val)) {
                return "手机号格式不正确";
            }
        }

        $data[$field] = $val;
    }

    if (!$is_edit && $postName) {
        $fields = [];
        foreach ((array)cache('mysql.' . $postName, false, false, $GLOBALS['mysql']['DB']['schema']) as $col) {
            $fields[] = $col['Field'];
        }
        if (in_array('device_sn', $fields, true)) {
            $data['device_sn'] = i('post.deviceSn.str', false, DEVICE_SN);
        }
        $data['created_ts'] = time();
    }

    return $data;
}

function _data_detail($db, $ret, $id, $withDevice = true) {
    if (!$id) _err('ID不能为空');

    if ($withDevice) {
        $deviceSn = i('post.deviceSn.str', false, DEVICE_SN);
        $db = $db->where("id=$id AND device_sn='$deviceSn'");
    } else {
        $db = $db->where("id=$id");
    }

    $info = $db->find();

    if ($info) {
        $ret['msg']  = '获取成功';
        $ret['data'] = $info;
    } else {
        _err('记录不存在');
    }

    _success($ret);
}

function _page($db, $ret) {
    $page = [];
    $page['current'] = i('post.page.current.int', false, 1);    
    $page['pageSize'] = i('post.page.pageSize.int', false, 10); 
    if ($page['current'] < 1) $page['current'] = 1;
    if ($page['pageSize'] < 1) $page['pageSize'] = 10;
    if ($page['pageSize'] > 200) $page['pageSize'] = 200;
    $ret['page'] = $page;

    $filter = i('post.filter');
    $filterSql = SqlFilter($filter);
    if ($filterSql) $db = $db-> where($filterSql);

    $order = i("post.order.str", false, "id DESC");
    
    $list = $db -> order($order) -> page($page['current'], $page['pageSize']);
    $ret['page']["total"] = $list['total'];
    $ret['list'] = $list['data'];
    
    return $ret;
}

function _parse_table_filter($filter) {
    $whereParts = [];
    $orderParts = [];

    if (isset($filter['like']) && is_array($filter['like'])) {
        foreach ($filter['like'] as $col => $val) {
            if (!preg_match('/^[a-zA-Z0-9_]+$/', $col)) continue;
            if (empty($val)) continue;
            $safe_val = addslashes($val);
            $whereParts[] = "`{$col}` LIKE '%{$safe_val}%'";
        }
    }

    if (isset($filter['where']) && is_array($filter['where'])) {
        foreach ($filter['where'] as $col => $val) {
            if (!preg_match('/^[a-zA-Z0-9_]+$/', $col)) continue;
            if ($val === '' || $val === null) continue;

            if (preg_match('/^#(\d+)#(\d+)$/', $val, $matches)) {
                $start_ts = (int)$matches[1];
                $end_ts = (int)$matches[2];
                $whereParts[] = "`{$col}` >= {$start_ts} AND `{$col}` <= {$end_ts}";
                continue;
            }

            if (strpos($val, ',') !== false) {
                $vals = array_map(function($v) { return "'" . addslashes(trim($v)) . "'"; }, explode(',', $val));
                $whereParts[] = "`{$col}` IN (" . implode(',', $vals) . ")";
            } else {
                $safe_val = addslashes($val);
                $whereParts[] = "`{$col}` = '{$safe_val}'";
            }
        }
    }

    if (isset($filter['sort']) && is_array($filter['sort'])) {
        foreach ($filter['sort'] as $col => $direction) {
            if (!preg_match('/^[a-zA-Z0-9_]+$/', $col)) continue;
            $dir = strtolower($direction) === 'desc' ? 'DESC' : 'ASC';
            $orderParts[] = "`{$col}` {$dir}";
        }
    }

    $whereSql = !empty($whereParts) ? implode(' AND ', $whereParts) : '';
    $orderSql = !empty($orderParts) ? implode(', ', $orderParts) : '';

    return ['where' => $whereSql, 'order' => $orderSql];
}

function _picker_data($db, $ret, $searchFields = [], $extraWhere = []) {
    $page = i('post.page');
    $current = isset($page['current']) ? (int)$page['current'] : 1;
    $pageSize = isset($page['pageSize']) ? (int)$page['pageSize'] : 30;
    if ($pageSize <= 0) $pageSize = 30;

    $search = i('post.search.*');

    $whereArr = [];

    if ($extraWhere) {
        foreach ($extraWhere as $k => $v) {
            $whereArr[] = "`{$k}` = '" . addslashes($v) . "'";
        }
    }

    if (isset($search['id']) && $search['id']) {
        $whereArr[] = "`id` = '" . addslashes($search['id']) . "'";
        unset($search['id']);
    }

    if (isset($search['id_in']) && $search['id_in']) {
        $ids = explode(',', $search['id_in']);
        $whereArr[] = "id IN (" . implode(',', array_map('intval', $ids)) . ")";
        unset($search['id_in']);
    }

    if (isset($search['keyword']) && $search['keyword'] !== '' && !empty($searchFields)) {
        $keyword = addslashes($search['keyword']);
        $orParts = [];
        foreach ($searchFields as $field) {
            $orParts[] = "`{$field}` LIKE '%{$keyword}%'";
        }
        if ($orParts) {
            $whereArr[] = '(' . implode(' OR ', $orParts) . ')';
        }
        unset($search['keyword']);
    }

    if ($search) {
        foreach ($search as $field => $val) {
            if ($val !== '' && $val !== null) {
                $whereArr[] = "`{$field}` = '" . addslashes($val) . "'";
            }
        }
    }

    $whereStr = !empty($whereArr) ? implode(' AND ', $whereArr) : '';

    $total = $whereStr ? $db->where($whereStr)->count() : $db->count();

    $data = $whereStr ? $db->where($whereStr)->limit(($current - 1) * $pageSize . ',' . $pageSize)->select() : $db->limit(($current - 1) * $pageSize . ',' . $pageSize)->select();

    $ret['list'] = $data;
    $ret['page'] = [
        'pageSize' => $pageSize,
        'total' => $total,
    ];
    _success($ret);
}

function get_system_config() {
    $config = table('_config')->select();
    $result = [];
    foreach ($config as $item) {
        $result[] = [
            'vkey' => $item['vkey'],
            'vconfig' => $item['vconfig'],
        ];
    }
    return $result;
}

function _convert_image_url($ret) {
    
    $routes = [
        '/admin/system/config',
    ];

    if (in_array($ret['uri'], $routes)) {
        return $ret;
    }

    if ( (!isset($ret['data']) || empty($ret['data']) ) and 
         (!isset($ret['list']) || empty($ret['list']) ) ) {
        return $ret;
    }

    $domainRow = table('_config')->where(['vkey' => 'resource_domain'])->find();
    $resourceDomain = $domainRow ? $domainRow['vconfig'] : '';
    if (empty($resourceDomain)) {
        return $ret;
    }
    $resourceDomain = rtrim($resourceDomain, '/');

    $json = json_encode($ret, JSON_UNESCAPED_UNICODE);
    if ($json === false) return $ret;

    $json = str_replace('#\/upload', $resourceDomain . '\/upload', $json);

    $ret = json_decode($json, true);

    return $ret;
}

function _mask_phone($mobile) {
    $mobile = trim((string)$mobile);
    if (mb_strlen($mobile) < 7) return $mobile;
    return mb_substr($mobile, 0, 3) . '****' . mb_substr($mobile, -4);
}
