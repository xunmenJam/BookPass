<?php

admin_route('/admin/region_list', 'region_list');
admin_route('/admin/region_add', 'region_add');
admin_route('/admin/region_edit', 'region_edit');
admin_route('/admin/region_del', 'region_del');
admin_route('/admin/region_detail', 'region_detail');

const REGION_VALIDATE_ADD_CONFIG = [
    'region_name' => ['type' => 'str', 'required' => true,  'name' => '区域名称'],
    'region_code' => ['type' => 'str', 'required' => false, 'name' => '区域编码', 'default' => ''],
    'need_audit'  => ['type' => 'int', 'required' => false, 'name' => '是否需要审批', 'default' => 2],
    'sort_order'  => ['type' => 'int', 'required' => false, 'name' => '排序', 'default' => 0],
    'description' => ['type' => 'str', 'required' => false, 'name' => '区域说明', 'default' => ''],
    'position'    => ['type' => 'str', 'required' => false, 'name' => '位置说明', 'default' => ''],
    'icon'        => ['type' => 'str', 'required' => false, 'name' => '图标', 'default' => ''],
    
    'custom_fields' => ['type' => 'str', 'required' => false, 'name' => '自定义表单', 'default' => ''],
    
    'companion_enabled' => ['type' => 'int', 'required' => false, 'name' => '随行人员明细', 'default' => 1],
    'companion_fields' => ['type' => 'str', 'required' => false, 'name' => '随行人员字段', 'default' => ''],
    
    'host_enabled' => ['type' => 'int', 'required' => false, 'name' => '被访人信息', 'default' => 1],

];
const REGION_VALIDATE_EDIT_CONFIG = [
    'region_name' => ['type' => 'str', 'required' => false, 'name' => '区域名称'],
    'region_code' => ['type' => 'str', 'required' => false, 'name' => '区域编码'],
    'need_audit'  => ['type' => 'int', 'required' => false, 'name' => '是否需要审批'],
    'sort_order'  => ['type' => 'int', 'required' => false, 'name' => '排序'],
    'description' => ['type' => 'str', 'required' => false, 'name' => '区域说明'],
    'position'    => ['type' => 'str', 'required' => false, 'name' => '位置说明'],
    'icon'        => ['type' => 'str', 'required' => false, 'name' => '图标'],
    'custom_fields' => ['type' => 'str', 'required' => false, 'name' => '自定义表单'],
    'companion_enabled' => ['type' => 'int', 'required' => false, 'name' => '随行人员明细'],
    'companion_fields' => ['type' => 'str', 'required' => false, 'name' => '随行人员字段'],
    'host_enabled' => ['type' => 'int', 'required' => false, 'name' => '被访人信息'],
];

function _region_preset_decode($json) {
    if ($json === '' || $json === null) return [];
    $decoded = json_decode((string)$json, true);
    if (!is_array($decoded)) return [];
    $list = [];
    foreach ($decoded as $item) {
        $str = trim((string)$item);
        if ($str !== '') $list[] = $str;
    }
    return $list;
}

function _region_clean_preset($input) {
    if ($input === false || $input === null) return null;
    $list = [];
    foreach ((array)$input as $item) {
        $str = mb_substr(trim((string)$item), 0, 30);
        if ($str === '') continue;
        if (!in_array($str, $list, true)) $list[] = $str;
        if (count($list) >= 50) break;
    }
    return $list ? json_encode($list, JSON_UNESCAPED_UNICODE) : '';
}

function _region_apply_presets(&$data) {
    $types = _region_clean_preset(i('post.region.visitor_types.*', false, false));
    if ($types !== null) $data['visitor_types'] = $types;
    $reasons = _region_clean_preset(i('post.region.visit_reasons.*', false, false));
    if ($reasons !== null) $data['visit_reasons'] = $reasons;
}

function _region_check_custom_fields($json) {
    if ($json === '' || $json === null) return '';
    $decoded = json_decode(i('v.html_d', ['v' => (string)$json]), true);
    if (!is_array($decoded)) _err('自定义表单必须是合法的 JSON 数组');
    return json_encode($decoded, JSON_UNESCAPED_UNICODE);
}

function _region_check_companion_fields($json) {
    if ($json === '' || $json === null) return '';
    $decoded = json_decode(i('v.html_d', ['v' => (string)$json]), true);
    if (!is_array($decoded)) _err('随行人员字段必须是合法的 JSON 数组');
    return json_encode($decoded, JSON_UNESCAPED_UNICODE);
}

function _region_save_attachments($regionId, $isEdit) {
    if ($isEdit) {
        table('attachments')->where("type IN ('agreement','video') AND relate_id=$regionId")->delete();
    }
    foreach ([['agreements', 'agreement'], ['videos', 'video']] as [$postKey, $type]) {
        $items = i("post.{$postKey}");
        if (!is_array($items)) continue;
        foreach ($items as $item) {
            $content = is_array($item) && isset($item['content']) ? trim((string)$item['content']) : '';
            if ($content === '') continue;
            $sort = is_array($item) && isset($item['sort']) ? (int)$item['sort'] : 0;
            $description = is_array($item) && isset($item['description']) ? (string)$item['description'] : '';
            $res = attachment_add($type, $regionId, $content, $sort, mb_substr($description, 0, 64));
            if (!$res['success']) _err('附件保存失败：' . $res['msg']);
        }
    }
}

function _region_row($row) {
    $row = $row instanceof ArrayObject ? $row->getArrayCopy() : (array)$row;
    $row['custom_fields'] = !empty($row['custom_fields']) ? i('custom_fields.html_d', $row) : '';
    $row['companion_fields'] = !empty($row['companion_fields']) ? i('companion_fields.html_d', $row) : '';
    $row['visitor_types'] = _region_preset_decode($row['visitor_types'] ?? '');
    $row['visit_reasons'] = _region_preset_decode($row['visit_reasons'] ?? '');
    $agreements = attachment_list('agreement', $row['id']);
    $videos = attachment_list('video', $row['id']);
    $row['agreement_count'] = $agreements['success'] ? count($agreements['data']) : 0;
    $row['video_count'] = $videos['success'] ? count($videos['data']) : 0;
    return $row;
}

function region_list($ret) {
    $page = i('post.page');
    $current = isset($page['current']) ? (int)$page['current'] : 1;
    $pageSize = isset($page['pageSize']) ? (int)$page['pageSize'] : 30;
    if ($pageSize <= 0) $pageSize = 30;

    $db = table('visitor_region');
    $filter = i('post.filter.*');
    $sql = _parse_table_filter($filter);
    if ($sql['where']) $db = $db->where($sql['where']);
    if ($sql['order']) $db = $db->order($sql['order']);
    else $db = $db->order('sort_order ASC, id ASC');

    $result = $db->page($current, $pageSize);
    $ret['list'] = array_map('_region_row', (array)$result['data']);
    $ret['page'] = ['pageSize' => $pageSize, 'total' => $result['total']];
    _success($ret);
}

function region_add($ret) {
    $data = _validate_data('region', REGION_VALIDATE_ADD_CONFIG, false);
    if (is_string($data)) _err($data);

    $data['custom_fields'] = _region_check_custom_fields($data['custom_fields'] ?? '');
    $data['companion_fields'] = _region_check_companion_fields($data['companion_fields'] ?? '');
    _region_apply_presets($data);
    $id = table('visitor_region')->insert($data);
    if (!$id) _err('系统错误，保存失败');

    _region_save_attachments($id, false);

    new_event([
        'event_name' => '区域新增',
        'mode' => 20,
        'description' => "新增来访区域 {$data['region_name']}",
        '_data' => json_encode(['id' => $id, 'region_name' => $data['region_name']], JSON_UNESCAPED_UNICODE),
    ]);

    $ret['msg'] = '来访区域添加成功';
    $ret['data'] = ['id' => $id];
    _success($ret);
}

function region_edit($ret) {
    $id = i('post.region.id.int');
    if (!$id) _err('ID不能为空');

    $exists = table('visitor_region')->where("id=$id")->find('id');
    if (!$exists) _err('记录不存在');

    $data = _validate_data('region', REGION_VALIDATE_EDIT_CONFIG, true);
    if (is_string($data)) _err($data);

    if (isset($data['custom_fields'])) {
        $data['custom_fields'] = _region_check_custom_fields($data['custom_fields']);
    }
    if (isset($data['companion_fields'])) {
        $data['companion_fields'] = _region_check_companion_fields($data['companion_fields']);
    }
    _region_apply_presets($data);
    if (!empty($data)) {
        $rows = table('visitor_region')->where("id=$id")->update($data);
        if ($rows === false) _err('更新失败');
    }

    if (i('post.agreements') !== false || i('post.videos') !== false) {
        _region_save_attachments($id, true);
    }

    new_event([
        'event_name' => '区域编辑',
        'mode' => 20,
        'description' => "编辑来访区域 id={$id}",
        '_data' => json_encode(['id' => $id], JSON_UNESCAPED_UNICODE),
    ]);

    $ret['msg'] = '更新成功';
    _success($ret);
}

function region_del($ret) {
    $idStr = i('post.region.id.str');
    if (!$idStr) _err('参数 ID 缺失');

    $ids = array_values(array_filter(array_map('intval', explode(',', $idStr))));
    if (!$ids) _err('参数 ID 无效');

    $idList = implode(',', $ids);
    table('attachments')->where("type IN ('agreement','video') AND relate_id IN ($idList)")->delete();
    $affected = table('visitor_region')->where("id IN ($idList)")->delete();
    if ($affected <= 0) _err('删除失败，记录不存在');

    $ret['msg'] = "已删除 {$affected} 个区域";
    _success($ret);
}

function region_detail($ret) {
    $id = i('post.region.id.int');
    if (!$id) _err('ID不能为空');

    $data = table('visitor_region')->where("id=$id")->find();
    if (!$data) _err('记录不存在');

    $row = _region_row($data);

    $agreements = attachment_list('agreement', $id);
    $videos = attachment_list('video', $id);
    $row['agreements'] = $agreements['success'] ? array_map('_attachment_row', $agreements['data']) : [];
    $row['videos'] = $videos['success'] ? array_map('_attachment_row', $videos['data']) : [];

    $ret['msg'] = '获取成功';
    $ret['data'] = $row;
    _success($ret);
}

function _attachment_row($item) {
    $row = $item instanceof ArrayObject ? $item->getArrayCopy() : (array)$item;
    $row['content'] = !empty($row['content']) ? i('content.html_d', $row) : '';
    return $row;
}
