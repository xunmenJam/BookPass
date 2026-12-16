<?php

function attachment_add($type, $relate_id, $content, $sort = 0, $description = '') {
    $data = [
        'type' => $type,
        'relate_id' => $relate_id,
        'content' => $content,
        'sort' => $sort,
        'description' => $description,
        'created_ts' => time(),
    ];

    $id = table('attachments')->insert($data);
    if (!$id) return ['success' => false, 'msg' => '新增失败'];

    return ['success' => true, 'id' => $id, 'msg' => '新增成功'];
}

function attachment_del($id) {
    $exist = table('attachments')->where("id=$id")->find('id');
    if (!$exist) return ['success' => false, 'msg' => '记录不存在'];

    $res = table('attachments')->where("id=$id")->delete();
    if ($res === false) return ['success' => false, 'msg' => '删除失败'];

    return ['success' => true, 'msg' => '删除成功'];
}

function attachment_list($type, $relate_id) {
    if (!$relate_id) return ['success' => false, 'msg' => '关联ID不能为空', 'data' => []];

    if ($type) {
        $db = table('attachments')->where("type='$type' AND relate_id=$relate_id");
    } else {
        $db = table('attachments')->where("relate_id=$relate_id");
    }
    $data = $db->order('sort ASC, id ASC')->select();

    return ['success' => true, 'data' => is_array($data) ? $data : (array)$data, 'msg' => 'ok'];
}
