<?php

route('/client/region_list', 'client_region_list');
route('/client/region_detail', 'client_region_detail');

function client_region_list($ret) {
    $rows = table('visitor_region')
        ->field('id,region_name,region_code,need_audit,description,position,icon,visitor_types,visit_reasons')
        ->order('sort_order ASC, id ASC')
        ->select();

    $list = [];
    foreach ($rows as $row) {
        $row = $row instanceof ArrayObject ? $row->getArrayCopy() : (array)$row;
        $list[] = [
            'id'            => (int)$row['id'],
            'region_name'   => i('region_name.html_d', $row),
            'region_code'   => (string)($row['region_code'] ?? ''),
            'need_audit'    => (int)($row['need_audit'] ?? 0),
            'description'   => i('description.html_d', $row) ?: '',
            'position'      => i('position.html_d', $row) ?: '',
            'icon'          => (string)($row['icon'] ?? ''),
            'visitor_types' => _region_preset_decode($row['visitor_types'] ?? ''),
            'visit_reasons' => _region_preset_decode($row['visit_reasons'] ?? ''),
        ];
    }

    $ret['msg'] = '获取成功';
    $ret['data'] = ['list' => $list];
    _success($ret);
}

function client_region_detail($ret) {
    $id = i('post.id.int');
    if (!$id) _err('参数错误');

    $row = table('visitor_region')->where("id=$id")->find();
    if (!$row) _err('区域不存在');

    $row = _region_row($row); 

    $customFields = json_decode((string)($row['custom_fields'] ?? ''), true);
    $agreements = attachment_list('agreement', $id);
    $videos = attachment_list('video', $id);

    $companionFields = json_decode((string)($row['companion_fields'] ?? ''), true);
    if (!is_array($companionFields) || count($companionFields) === 0) {
        $companionFields = [
            ['key' => 'name', 'label' => '姓名', 'type' => 'Input', 'required' => true],
        ];
    }

    $ret['msg'] = '获取成功';
    $ret['data'] = [
        'id'            => (int)$row['id'],
        'region_name'   => i('region_name.html_d', $row),
        'region_code'   => (string)($row['region_code'] ?? ''),
        'need_audit'    => (int)($row['need_audit'] ?? 0),
        'description'   => i('description.html_d', $row) ?: '',
        'position'      => i('position.html_d', $row) ?: '',
        'visitor_types' => $row['visitor_types'],
        'visit_reasons' => $row['visit_reasons'],
        'custom_fields' => is_array($customFields) ? $customFields : [],
        
		'companion_enabled' => (int)($row['companion_enabled'] ?? 1),
		'companion_fields' => $companionFields,
		
		'host_enabled' => (string)($row['host_enabled'] ?? 1),
        'agreements'    => $agreements['success'] ? array_map('_attachment_row', (array)$agreements['data']) : [],
        'videos'        => $videos['success'] ? array_map('_attachment_row', (array)$videos['data']) : [],
    ];
    _success($ret);
}
