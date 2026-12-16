<?php

admin_route('/admin/org_list', 'org_list');
admin_route('/admin/org_add', 'org_add');
admin_route('/admin/org_edit', 'org_edit');
admin_route('/admin/org_del', 'org_del');
admin_route('/admin/org_detail', 'org_detail');

const ORG_VALIDATE_ADD_CONFIG = [
    'org_name'       => ['type' => 'str', 'required' => true,  'name' => '部门机构名称'],
    'parent_id'      => ['type' => 'int', 'required' => false, 'name' => '上级部门机构', 'default' => 0],
    'org_type'       => ['type' => 'str', 'required' => false, 'name' => '部门机构类型', 'default' => 'DEPT'],
    'org_code'       => ['type' => 'str', 'required' => false, 'name' => '部门机构编码'],
    'contact_person' => ['type' => 'str', 'required' => false, 'name' => '联系人'],
    'contact_phone'  => ['type' => 'str', 'required' => false, 'name' => '联系电话'],
    'description'    => ['type' => 'str', 'required' => false, 'name' => '简介'],
    'address'        => ['type' => 'str', 'required' => false, 'name' => '地址'],
    'sort_order'     => ['type' => 'int', 'required' => false, 'name' => '排序', 'default' => 0],
];
const ORG_VALIDATE_EDIT_CONFIG = [
    'org_name'       => ['type' => 'str', 'required' => false, 'name' => '部门机构名称'],
    'parent_id'      => ['type' => 'int', 'required' => false, 'name' => '上级部门机构', 'default' => 0],
    'org_type'       => ['type' => 'str', 'required' => false, 'name' => '部门机构类型', 'default' => 'DEPT'],
    'org_code'       => ['type' => 'str', 'required' => false, 'name' => '部门机构编码'],
    'contact_person' => ['type' => 'str', 'required' => false, 'name' => '联系人'],
    'contact_phone'  => ['type' => 'str', 'required' => false, 'name' => '联系电话'],
    'description'    => ['type' => 'str', 'required' => false, 'name' => '简介'],
    'address'        => ['type' => 'str', 'required' => false, 'name' => '地址'],
    'sort_order'     => ['type' => 'int', 'required' => false, 'name' => '排序', 'default' => 0],
];

function org_list($ret) {
    $page = i('post.page');
    $current = isset($page['current']) ? (int)$page['current'] : 1;
    $pageSize = isset($page['pageSize']) ? (int)$page['pageSize'] : 30;
    if ($pageSize <= 0) $pageSize = 30;

    $db = table('org_structure');

    $filter = i('post.filter.*');
    $sql = _parse_table_filter($filter);
    if ($sql['where']) $db = $db->where($sql['where']);
    if ($sql['order']) $db = $db->order($sql['order']);

    $result = $db->page($current, $pageSize);

    $ret['list'] = array_map(function ($item) {
        return method_exists($item, 'getArrayCopy') ? $item->getArrayCopy() : (array)$item;
    }, (array)$result['data']);
    $ret['page'] = [
        'pageSize' => $pageSize,
        'total'    => $result['total'],
        'pages'    => $result['pages'],
    ];
    _success($ret);
}

function org_add($ret) {
    $data = _validate_data('org', ORG_VALIDATE_ADD_CONFIG, false);
    if (is_string($data)) _err($data);

    $parent_id = (int)$data['parent_id'];
    if ($parent_id > 0) {
        $parent = table('org_structure')->where(['id' => $parent_id])->find('id');
        if (!$parent) _err('上级部门机构不存在');
    }

    $insert_id = table('org_structure')->insert($data);
    if (!$insert_id) _err('组织新增失败');

    new_event([
        'event_name' => '组织新增',
        'mode' => 10,
        'description' => "新增组织 {$data['org_name']}(ID:{$insert_id})",
        '_data' => json_encode(['id' => $insert_id, 'org_name' => $data['org_name']]),
    ]);

    $ret['msg'] = '组织新增成功';
    $ret['data'] = ['id' => $insert_id];
    _success($ret);
}

function org_edit($ret) {
    $id = i('post.org.id.int');
    if (!$id) _err('参数缺失：组织ID');

    $org = table('org_structure')->where(['id' => $id])->find();
    if (!$org) _err('组织不存在');

    $data = _validate_data('org', ORG_VALIDATE_EDIT_CONFIG, true);
    if (is_string($data)) _err($data);

    if (isset($data['parent_id']) && (int)$data['parent_id'] === $id) _err('上级部门机构不能是自己');

    $parent_id = (int)$data['parent_id'];
    if ($parent_id > 0) {
        $parent = table('org_structure')->where(['id' => $parent_id])->find('id');
        if (!$parent) _err('上级部门机构不存在');
    }

    table('org_structure')->where(['id' => $id])->update($data);

    new_event([
        'event_name' => '组织编辑',
        'mode' => 10,
        'description' => "修改组织信息 ID:{$id}",
        '_data' => json_encode(['id' => $id, 'fields' => array_keys($data)]),
    ]);

    $ret['msg'] = '组织信息更新成功';
    _success($ret);
}

function org_del($ret) {
    $idStr = i('post.org.id.str');
    if (!$idStr) _err('参数 ID 缺失');

    $ids = array_filter(array_map('intval', explode(',', $idStr)));
    if (empty($ids)) _err('参数 ID 无效');

    foreach ($ids as $id) {
        $has_children = table('org_structure')->where(['parent_id' => $id])->count();
        if ($has_children) _err("组织 ID:{$id} 下存在子组织，请先删除或转移子组织");
        $has_staff = table('users')->where(['org_id' => $id, 'user_type' => 1])->count();
        if ($has_staff) _err("组织 ID:{$id} 下存在员工，请先转移员工");
    }

    $idList = implode(',', $ids);
    table('org_structure')->where("id IN ({$idList})")->delete();

    new_event([
        'event_name' => '组织删除',
        'mode' => 10,
        'description' => "删除组织 ID:{$idList}",
        '_data' => json_encode(['ids' => array_values($ids)]),
    ]);

    $ret['msg'] = '组织删除成功';
    _success($ret);
}

function org_detail($ret) {
    $id = i('post.org.id.int');
    if (!$id) _err('ID不能为空');

    _data_detail(table('org_structure'), $ret, $id);
}
