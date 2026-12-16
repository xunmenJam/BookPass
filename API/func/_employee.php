<?php

admin_route('/admin/employee_list', 'employee_list');
admin_route('/admin/employee_add', 'employee_add');
admin_route('/admin/employee_edit', 'employee_edit');
admin_route('/admin/employee_del', 'employee_del');
admin_route('/admin/employee_detail', 'employee_detail');

const EMPLOYEE_VALIDATE_ADD_CONFIG = [
    'org_id'       => ['type' => 'int', 'required' => true,  'name' => '所属组织ID'],
    'name'         => ['type' => 'str', 'required' => true,  'name' => '姓名'],
    'mobile'       => ['type' => 'str', 'required' => false, 'name' => '手机号'],
    'emp_no'       => ['type' => 'str', 'required' => false, 'name' => '工号', 'default' => ''],
    'id_card'      => ['type' => 'str', 'required' => false, 'name' => '身份证号', 'default' => ''],
    'gender'       => ['type' => 'int', 'required' => false, 'name' => '性别', 'default' => 0], 
    'status'       => ['type' => 'int', 'required' => false, 'name' => '状态', 'default' => 2], 
    'avatar'       => ['type' => 'str', 'required' => false, 'name' => '头像', 'default' => ''],
    'audit_remark' => ['type' => 'str', 'required' => false, 'name' => '备注', 'default' => ''],
];
const EMPLOYEE_VALIDATE_EDIT_CONFIG = [
    'org_id'       => ['type' => 'int', 'required' => true,  'name' => '所属组织ID'],
    'name'         => ['type' => 'str', 'required' => true,  'name' => '姓名'],
    'mobile'       => ['type' => 'str', 'required' => false, 'name' => '手机号'],
    'emp_no'       => ['type' => 'str', 'required' => false, 'name' => '工号', 'default' => ''],
    'id_card'      => ['type' => 'str', 'required' => false, 'name' => '身份证号', 'default' => ''],
    'gender'       => ['type' => 'int', 'required' => false, 'name' => '性别', 'default' => 0],
    'status'       => ['type' => 'int', 'required' => false, 'name' => '状态', 'default' => 2],
    'avatar'       => ['type' => 'str', 'required' => false, 'name' => '头像', 'default' => ''],
    'audit_remark' => ['type' => 'str', 'required' => false, 'name' => '备注', 'default' => ''],
];

function employee_list($ret) {
    $page = i('post.page');
    $current = isset($page['current']) ? (int)$page['current'] : 1;
    $pageSize = isset($page['pageSize']) ? (int)$page['pageSize'] : 30;
    if ($pageSize <= 0) $pageSize = 30;

    $db = emp_query();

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

function employee_add($ret) {
    $data = _validate_data('employee', EMPLOYEE_VALIDATE_ADD_CONFIG, false);
    if (is_string($data)) _err($data);

    $profileData = [];
    foreach (['gender', 'id_card', 'avatar'] as $f) {
        if (array_key_exists($f, $data)) { $profileData[$f] = $data[$f]; unset($data[$f]); }
    }
    $data['user_type'] = 1;
    $insert_id = table('users')->insert($data);
    if (!$insert_id) _err('员工新增失败，数据库写入错误');

    _upsert_profile($insert_id, $profileData);

    new_event([
        'event_name' => '员工新增',
        'mode' => 10,
        'description' => "新增员工 {$data['name']}(UID:{$insert_id})",
        '_data' => json_encode(['uid' => $insert_id, 'name' => $data['name']]),
    ]);

    $ret['msg'] = '员工新增成功';
    $ret['data'] = ['id' => $insert_id];
    _success($ret);
}

function employee_edit($ret) {
    $id = i('post.employee.id.int');
    if (!$id) _err('参数缺失：员工ID');

    $emp = emp_query()->where(['id' => $id])->find();
    if (!$emp) _err('员工不存在');

    $data = _validate_data('employee', EMPLOYEE_VALIDATE_EDIT_CONFIG, true);
    if (is_string($data)) _err($data);

    $profileData = [];
    foreach (['gender', 'id_card', 'avatar'] as $f) {
        if (array_key_exists($f, $data)) { $profileData[$f] = $data[$f]; unset($data[$f]); }
    }

    if ($data) {
        $affected = table('users')->where(['id' => $id])->update($data);
        if ($affected === false) _err('更新失败，请稍后重试');
    }
    _upsert_profile($id, $profileData);

    new_event([
        'event_name' => '员工编辑',
        'mode' => 10,
        'description' => "修改员工信息 UID:{$id}",
        '_data' => json_encode(['uid' => $id, 'fields' => array_keys($data)]),
    ]);

    $ret['msg'] = '员工信息更新成功';
    _success($ret);
}

function employee_del($ret) {
    $idStr = i('post.employee.id.str');
    if (!$idStr) _err('参数 ID 缺失');

    $ids = array_filter(array_map('intval', explode(',', $idStr)));
    if (empty($ids)) _err('参数 ID 无效');

    $idList = implode(',', $ids);
    table('users')->where("id IN ({$idList}) AND user_type=1")->delete();
    table('user_profiles')->where("user_id IN ({$idList})")->delete();

    new_event([
        'event_name' => '员工删除',
        'mode' => 10,
        'description' => "删除员工 ID:{$idList}",
        '_data' => json_encode(['ids' => array_values($ids)]),
    ]);

    $ret['msg'] = '员工删除成功';
    _success($ret);
}

function employee_detail($ret) {
    $id = i('post.employee.id.int');
    if (!$id) _err('ID不能为空');

    _data_detail(emp_query(), $ret, $id);
}
