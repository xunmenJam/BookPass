<?php

client_route('/client/reserve_submit', 'client_reserve_submit');
client_route('/client/host_options', 'client_host_options');

function client_reserve_submit($ret) {
    $auth = $ret['auth_user'] ?? [];
    $vuid = (int)($auth['vuid'] ?? 0);
    if ($vuid <= 0) _err(['code' => -234, 'msg' => '请先登录']);

    $regionId = (int)i('post.region_id.int');
    $name = (string)i('post.visitor_name.str', false, '');
    $phone = (string)i('post.visitor_phone.str', false, '');
    $idType = (string)i('post.id_type.str', false, '');
    $idNumber = (string)i('post.id_number.str', false, '');
    $visitorType = (string)i('post.visitor_type.str', false, '');
    $visitReason = (string)i('post.visit_reason.str', false, '');
    $visitTs = (int)i('post.resv_visit_ts.int');
    $departTs = (int)i('post.resv_depart_ts.int', false, 0);
    $companion = (int)i('post.companion_count.int', false, 0);
    
    $companionRows = i('post.companion_data');
    if (!is_array($companionRows)) $companionRows = [];
    
    $answers = i('post.form_data');
    if (!is_array($answers)) $answers = [];
    $agreed = (int)i('post.agreement_agreed.int');
    $watched = (int)i('post.video_watched.int');
    $hostEmpId = (int)i('post.host_emp_id.int');

    if (!$regionId) _err('请选择来访区域');
    $region = table('visitor_region')->where("id=$regionId")->find();
    if (!$region) _err('区域不存在');
    
    $hostEnabled = (int)($region['host_enabled'] ?? 1) === 1;
    if ($hostEnabled) {
        if ($hostEmpId <= 0) _err('请选择被访人');
        $host = table('users')->where("id={$hostEmpId} AND user_type=1")->find();
        if (!$host) _err('被访人不存在');
    } else {
        $hostEmpId = 0;
    }
    if ($name === '') _err('请填写姓名');
    if (!preg_match('/^1\d{10}$/', $phone)) _err('请填写正确的手机号');
    if ($visitTs <= 0) _err('请选择来访时间');
    if ($departTs > 0 && $departTs <= $visitTs) _err('离开时间需晚于来访时间');

    $agreements = attachment_list('agreement', $regionId);
    $hasAgreement = $agreements['success'] && count((array)$agreements['data']) > 0;
    if ($hasAgreement && $agreed !== 1) _err('请先阅读并同意协议');
    $videos = attachment_list('video', $regionId);
    $hasVideo = $videos['success'] && count((array)$videos['data']) > 0;
    if ($hasVideo && $watched !== 1) _err('请先完整观看安全视频');

    if (!is_array($answers)) $answers = [];
    $fields = json_decode((string)($region['custom_fields'] ?? ''), true);
    if (is_array($fields)) {
        foreach ($fields as $f) {
            if (!is_array($f) || empty($f['required'])) continue;
            $v = $answers[$f['key']] ?? '';
            if ($v === '' || $v === null || $v === false || (is_array($v) && count($v) === 0)) {
                _err('请填写「' . ($f['label'] ?? '必填项') . '」');
            }
        }
    }
    $formDataJson = json_encode($answers, JSON_UNESCAPED_UNICODE);

    $companionEnabled = (int)($region['companion_enabled'] ?? 1) === 2;
    $companionDataJson = '';
    if ($companionEnabled) {
        $companion = count($companionRows); 
        $compFields = json_decode((string)($region['companion_fields'] ?? ''), true);
        if (!is_array($compFields) || count($compFields) === 0) {
            $compFields = [['key' => 'name', 'label' => '姓名', 'type' => 'Input', 'required' => true]];
        }
        $idx = 0;
        foreach ($companionRows as $row) {
            $idx++;
            if (!is_array($row)) _err("随行人员第 {$idx} 行数据错误");
            $cPhone = trim((string)($row['phone'] ?? ''));
            if (!preg_match('/^1\d{10}$/', $cPhone)) _err("随行人员第 {$idx} 人手机号必填且需为 11 位");
            foreach ($compFields as $f) {
                if (!is_array($f) || empty($f['required'])) continue;
                $v = $row[$f['key']] ?? '';
                if ($v === '' || $v === null || $v === false || (is_array($v) && count($v) === 0)) {
                    _err("随行人员第 {$idx} 人请填写「" . ($f['label'] ?? '必填项') . "」");
                }
            }
        }
        if (count($companionRows) > 0) {
            $companionDataJson = json_encode(array_values($companionRows), JSON_UNESCAPED_UNICODE);
        }
    } else {
        $companionRows = []; 
    }

    table('visitor_records')->insert([
        'device_sn'       => '',
        'region_id'       => $regionId,
        'user_id'         => $vuid,
        'host_emp_id'     => $hostEmpId,
        'visitor_name'    => $name,
        'visitor_phone'   => $phone,
        'id_type'         => $idType,
        'id_number'       => $idNumber,
        'visitor_type'    => $visitorType,
        'visit_reason'    => $visitReason,
        'resv_visit_ts'   => $visitTs,
        'resv_depart_ts'  => $departTs,
        'companion_count' => $companion,
        'companion_data'  => $companionDataJson,
        'form_data'       => $formDataJson,
        'source'          => 1, 

        'status'          => 1,
        'created_ts'      => time(),
    ]);
    $rid = mysqli_insert_id($GLOBALS['DB']);

    $needAudit = (int)$region['need_audit'] === 1;
    $ret['msg'] = $needAudit ? '预约已提交，等待审核' : '预约成功';
    $ret['data'] = [
        'id'         => (int)$rid,
        'need_audit' => $needAudit ? 1 : 0,
    ];
    _success($ret);
}

function client_host_options($ret) {
    $vuid = (int)($ret['auth_user']['vuid'] ?? 0);
    if ($vuid <= 0) _err(['code' => -234, 'msg' => '请先登录']);

    $orgs = [];
    $orgIds = [];
    foreach ((array)table('org_structure')->order('sort_order ASC, id ASC')->select() as $o) {
        $o = (array)$o;
        $orgs[] = ['id' => (string)$o['id'], 'org_name' => (string)$o['org_name']];
        $orgIds[] = (int)$o['id'];
    }

    $emps = [];
    foreach ((array)table('users')->where('user_type=1')->order('org_id ASC, id ASC')->select() as $u) {
        $u = (array)$u;
        $orgId = (int)($u['org_id'] ?? 0);
        $orgName = '';
        foreach ($orgIds as $gi => $gid) {
            if ($gid === $orgId) { $orgName = $orgs[$gi]['org_name']; break; }
        }
        $emps[] = [
            'id'      => (string)$u['id'],
            'name'    => (string)($u['name'] ?? ''),
            'mobile'  => (string)($u['mobile'] ?? ''),
            'org_id'  => (string)$orgId,
            'org_name'=> $orgName,
        ];
    }

    $ret['data'] = ['orgs' => $orgs, 'emps' => $emps];
    _success($ret);
}
