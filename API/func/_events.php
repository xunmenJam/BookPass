<?php



function new_event($data = []) {
    global $fatso;

    $ip = isset($fatso['base']) ? $fatso['base']->get_client_ip() : '';
    $defaults = [
        'event_name' => '未知事件',
        'ip' => $ip,
        'pass_id' => 0,
        'direction' => 0,
        'location' => '',
        'capture_img' => '',
        'mode' => 0,
        'description' => '',
        'created_ts' => time(),
        'visitor_id' => 0,
        'vehicle_id' => 0,
        'employee_id' => 0,
        '_data' => '',
        '_reply' => '',
        'submit' => 0,
    ];

    $insertData = array_merge($defaults, $data);

    
    if (!$insertData['created_ts']) {
        $insertData['created_ts'] = time();
    }

    return table('events')->insert($insertData);
}


admin_route('/admin/event_list', 'event_list');
admin_route('/admin/event_detail', 'event_detail');


function event_list($ret) {
    $page = i('post.page');
    $current = isset($page['current']) ? (int)$page['current'] : 1;
    $pageSize = isset($page['pageSize']) ? (int)$page['pageSize'] : 30;
    if ($pageSize <= 0) $pageSize = 30;

    $db = table('events');

    $filter = i('post.filter.*');
    $sql = _parse_table_filter($filter);
    if ($sql['where']) $db = $db->where($sql['where']);
    if ($sql['order']) $db = $db->order($sql['order']);

    $result = $db->page($current, $pageSize);

    $ret['list'] = [];
    foreach ($result['data'] as $item) {
        $row = method_exists($item, 'getArrayCopy') ? $item->getArrayCopy() : (array)$item;
        
        if (isset($row['description']) && strlen($row['description']) > 100) {
            $row['description'] = mb_substr($row['description'], 0, 100) . '...';
        }
        if (isset($row['_data']) && strlen($row['_data']) > 200) {
            $row['_data'] = mb_substr($row['_data'], 0, 200) . '...';
        }
        $ret['list'][] = $row;
    }
    $ret['page'] = [
        'pageSize' => $pageSize,
        'total'    => $result['total'],
        'pages'    => $result['pages'],
    ];
    _success($ret);
}


function event_detail($ret) {
    $id = i('post.events.id.int');
    if (!$id) _err('ID不能为空');

    $event = table('events')->where("id=$id")->find();
    if (!$event) _err('日志记录不存在');

    $ret['data'] = $event;
    _success($ret);
}
