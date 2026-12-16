<?php

admin_route('/admin/flow_detail', 'flow_detail');
admin_route('/admin/flow_save', 'flow_save');
admin_route('/admin/flow_test', 'flow_test');

function _flow_node_types() {
    return ['start', 'approval', 'condition', 'cc', 'end'];
}

function _flow_cond_fields() {
    return [
        'visitor_type'    => '访客类型（字符串相等）',
        'region_id'       => '来访区域ID（相等）',
        'companion_count' => '随行人数（大于等于）',
    ];
}

function _flow_latest() {
    $row = table('approval_flows')->order('version DESC')->find();
    return $row ? ($row instanceof ArrayObject ? $row->getArrayCopy() : (array)$row) : null;
}

function _flow_current() {
    $row = _flow_latest();
    if (!$row) return null;
    $flow = json_decode((string)$row['flow_json'], true);
    if (!is_array($flow) || empty($flow['nodes'])) return null;
    $flow['_version'] = (int)$row['version'];
    return $flow;
}

function _flow_node_map($flow) {
    $map = [];
    foreach ((array)($flow['nodes'] ?? []) as $n) $map[(string)$n['id']] = $n;
    return $map;
}

function _flow_out_edges($flow) {
    $map = [];
    foreach ((array)($flow['edges'] ?? []) as $e) $map[(string)$e['source']][] = $e;
    return $map;
}

function _flow_validate($flow) {
    if (!is_array($flow)) return '流程数据必须是 JSON 对象';
    $nodes = $flow['nodes'] ?? null;
    $edges = $flow['edges'] ?? null;
    if (!is_array($nodes) || !is_array($edges)) return '流程必须包含 nodes 与 edges 数组';
    if (count($nodes) < 2) return '流程至少需要开始与结束节点';

    $types = _flow_node_types();
    $nodeMap = [];
    $startCnt = 0; $endCnt = 0; $approvalCnt = 0;
    foreach ($nodes as $n) {
        if (!is_array($n)) return '节点必须是对象';
        $id = (string)($n['id'] ?? '');
        $type = (string)($n['type'] ?? '');
        if ($id === '' || strlen($id) > 32) return '节点 ID 不能为空且不超过 32 字符';
        if (isset($nodeMap[$id])) return "节点 ID 重复：{$id}";
        if (!in_array($type, $types, true)) return "未知节点类型：{$type}";
        if ($type === 'start') $startCnt++;
        if ($type === 'end') $endCnt++;
        if ($type === 'approval') {
            $approvalCnt++;
            $data = is_array($n['data'] ?? null) ? $n['data'] : [];
            $admins = array_values(array_filter(array_map('intval', (array)($data['admins'] ?? []))));
            $host = !empty($data['host']);
            if (!$host && !$admins) return "审批节点「{$id}」未指定审批人";
        }
        $nodeMap[$id] = $n;
    }
    if ($startCnt !== 1) return '流程必须恰好一个开始节点';
    if ($endCnt !== 1) return '流程必须恰好一个结束节点';
    if ($approvalCnt === 0) return '流程至少需要一个审批节点（不支持免审直通）';

    $inDeg = []; $startOut = 0;
    foreach ($edges as $e) {
        if (!is_array($e)) return '连线必须是对象';
        $src = (string)($e['source'] ?? '');
        $dst = (string)($e['target'] ?? '');
        if (!isset($nodeMap[$src]) || !isset($nodeMap[$dst])) return "连线引用了不存在的节点：{$src} → {$dst}";
        if ($src === $dst) return "节点不能连接自己：{$src}";
        if ($nodeMap[$dst]['type'] === 'start') return '开始节点不允许有入边';
        if ($nodeMap[$src]['type'] === 'end') return '结束节点不允许有出边';
        if ($nodeMap[$src]['type'] === 'start') $startOut++;
        $inDeg[$dst] = ($inDeg[$dst] ?? 0) + 1;
    }
    if ($startOut !== 1) return '开始节点必须且只能有一条出边';
    foreach ($nodeMap as $id => $n) {
        if ($n['type'] !== 'start' && ($inDeg[$id] ?? 0) === 0) return "节点「{$id}」没有入边（不可达）";
    }
    return true;
}

function flow_detail($ret) {
    $row = _flow_latest();
    $flow = null;
    if ($row) $flow = json_decode((string)$row['flow_json'], true);
    $ret['msg'] = $row ? '获取成功' : '尚未配置流程';
    $ret['data'] = [
        'version'    => $row ? (int)$row['version'] : 0,
        'flow'       => $flow ?: ['nodes' => [], 'edges' => []],
        'node_count' => $row ? (int)$row['node_count'] : 0,
        'remark'     => $row ? (string)$row['remark'] : '',
        'created_ts' => $row ? (int)$row['created_ts'] : 0,
        'cond_fields' => _flow_cond_fields(),
    ];
    _success($ret);
}

function _flow_clean($raw) {
    $flow = $raw;
    if (!is_array($flow)) _err('缺少流程数据');
    $cleanNodes = []; $cleanEdges = [];
    foreach ((array)($flow['nodes'] ?? []) as $n) {
        if (!is_array($n)) continue;
        $data = is_array($n['data'] ?? null) ? $n['data'] : [];
        $clean = [
            'id'   => (string)($n['id'] ?? ''),
            'type' => (string)($n['type'] ?? ''),
            'position' => ['x' => (int)($n['position']['x'] ?? 0), 'y' => (int)($n['position']['y'] ?? 0)],
            'data' => [
                'label'  => mb_substr(trim((string)($data['label'] ?? '')), 0, 30),
                'mode'   => ($data['mode'] ?? 'any') === 'all' ? 'all' : 'any',
                'host'   => !empty($data['host']),
                'admins' => array_values(array_filter(array_map('intval', (array)($data['admins'] ?? [])))),
            ],
        ];
        $cleanNodes[] = $clean;
    }
    foreach ((array)($flow['edges'] ?? []) as $e) {
        if (!is_array($e)) continue;
        $data = is_array($e['data'] ?? null) ? $e['data'] : [];
        $cond = null;
        if (is_array($data['cond'] ?? null)) {
            $field = (string)($data['cond']['field'] ?? '');
            if (array_key_exists($field, _flow_cond_fields())) {
                $cond = ['field' => $field, 'op' => 'eq', 'value' => (string)($data['cond']['value'] ?? '')];
                if ($field === 'companion_count') $cond['op'] = 'gte';
            }
        }
        $cleanEdges[] = [
            'id'     => (string)($e['id'] ?? ''),
            'source' => (string)($e['source'] ?? ''),
            'target' => (string)($e['target'] ?? ''),
            'data'   => ['cond' => $cond, 'isDefault' => !empty($data['isDefault'])],
        ];
    }
    return ['nodes' => $cleanNodes, 'edges' => $cleanEdges];
}

function flow_save($ret) {
    $flow = _flow_clean(i('post.flow.flow.*', false, false));
    $check = _flow_validate($flow);
    if ($check !== true) _err($check);

    $remark = mb_substr((string)i('post.flow.remark.str', false, ''), 0, 255);
    $version = (int)table('approval_flows')->order('version DESC')->find('version') + 1;
    $id = table('approval_flows')->insert([
        'version'    => $version,
        'flow_json'  => json_encode($flow, JSON_UNESCAPED_UNICODE),
        'node_count' => count($cleanNodes),
        'remark'     => $remark,
        'created_ts' => time(),
    ]);
    if (!$id) _err('系统错误，保存失败');

    new_event([
        'event_name' => '审批流程发布',
        'mode' => 20,
        'description' => "发布审批流程 v{$version}（" . count($cleanNodes) . " 节点）" . ($remark !== '' ? "：{$remark}" : ''),
        '_data' => json_encode(['version' => $version, 'node_count' => count($cleanNodes)], JSON_UNESCAPED_UNICODE),
    ]);

    $ret['msg'] = "已发布 v{$version}";
    $ret['data'] = ['id' => $id, 'version' => $version];
    _success($ret);
}

function _flow_init_for_record($recordId) {
    $flow = _flow_current();
    if (!$flow) return [0, ''];
    $outs = _flow_out_edges($flow);
    $startEdges = $outs['start'] ?? [];
    if (!$startEdges) return [0, ''];
    $nodeId = (string)$startEdges[0]['target'];
    
    table('visitor_records')->where("id=$recordId")->update([
        'flow_version' => $flow['_version'],
        'current_node' => $nodeId,
    ]);
    return [$flow['_version'], $nodeId];
}

function _flow_node_label($flow, $nodeId) {
    $map = _flow_node_map($flow);
    $n = $map[$nodeId] ?? null;
    if (!$n) return $nodeId;
    $label = trim((string)($n['data']['label'] ?? ''));
    return $label !== '' ? $label : $nodeId;
}

function _flow_cond_match($cond, $rec) {
    if (!is_array($cond) || empty($cond['field'])) return true; 
    $field = (string)$cond['field'];
    $value = (string)($cond['value'] ?? '');
    $actual = null;
    if ($field === 'visitor_type') $actual = (string)($rec['visitor_type'] ?? '');
    elseif ($field === 'region_id') $actual = (string)($rec['region_id'] ?? '');
    elseif ($field === 'companion_count') {
        
        return (int)($rec['companion_count'] ?? 0) >= (int)$value;
    } else return true;
    return $value !== '' && strcasecmp($actual, $value) === 0;
}

function _flow_admin_name($uid) {
    static $cache = [];
    $uid = (int)$uid;
    if (!$uid) return '';
    if (!isset($cache[$uid])) {
        $m = table('manage')->where('id', $uid)->find();
        $name = '';
        if ($m) {
            $m = $m instanceof ArrayObject ? $m->getArrayCopy() : (array)$m;
            $name = trim((string)($m['rem'] ?? ''));
            if ($name === '') $name = trim((string)($m['loginid'] ?? ''));
        }
        $cache[$uid] = $name !== '' ? $name : ('#' . $uid);
    }
    return $cache[$uid];
}

function flow_test($ret) {
    $flow = _flow_clean(i('post.flow.flow.*', false, false));
    $check = _flow_validate($flow);
    if ($check !== true) _err($check);

    $id = (int)i('post.approval.id.int', false, 0);
    if ($id <= 0) _err('请选择要测试的审批单');
    $row = table('visitor_records')->where('id', $id)->find();
    if (!$row) _err('审批单不存在');
    $rec = $row instanceof ArrayObject ? $row->getArrayCopy() : (array)$row;

    $map = _flow_node_map($flow);
    $outs = _flow_out_edges($flow);
    $fields = _flow_cond_fields();
    $steps = [];
    $cur = 'start';
    $guard = 0;
    while ($guard++ < 50) {
        $node = $map[$cur] ?? null;
        if (!$node) { $steps[] = ['type' => 'error', 'label' => '流程中断', 'detail' => '引用了不存在的节点：' . $cur]; break; }
        $type = (string)$node['type'];
        $label = _flow_node_label($flow, $cur);
        $d = is_array($node['data'] ?? null) ? $node['data'] : [];

        if ($type === 'start') {
            $steps[] = ['type' => 'start', 'label' => $label, 'detail' => '访客提交预约申请'];
        } elseif ($type === 'approval') {
            $names = [];
            foreach ((array)($d['admins'] ?? []) as $uid) $names[] = _flow_admin_name($uid);
            if (!empty($d['host'])) $names[] = '被访员工本人';
            $steps[] = [
                'type' => 'approval', 'label' => $label,
                'detail' => '审批人：' . (implode('、', $names) ?: '未指定') . '（' . (($d['mode'] ?? 'any') === 'all' ? '全部通过' : '任一通过') . '）→ 模拟通过',
            ];
        } elseif ($type === 'cc') {
            $names = [];
            foreach ((array)($d['admins'] ?? []) as $uid) $names[] = _flow_admin_name($uid);
            if (!empty($d['host'])) $names[] = '被访员工本人';
            $steps[] = ['type' => 'cc', 'label' => $label, 'detail' => '抄送通知：' . (implode('、', $names) ?: '未指定') . '（不审批）'];
        } elseif ($type === 'condition') {
            $edges = $outs[$cur] ?? [];
            $picked = null; $fallback = null; $hit = null;
            foreach ($edges as $e) {
                $ed = is_array($e['data'] ?? null) ? $e['data'] : [];
                if (!empty($ed['isDefault'])) { $fallback = $e; continue; }
                if (!empty($ed['cond']) && _flow_cond_match($ed['cond'], $rec)) { $picked = $e; $hit = $ed['cond']; break; }
            }
            if (!$picked) $picked = $fallback ?: ($edges[0] ?? null);
            if (!$picked) { $steps[] = ['type' => 'error', 'label' => $label, 'detail' => '该分支没有出线，流程中断']; break; }
            $detail = $hit
                ? '命中条件：' . ($fields[$hit['field']] ?? $hit['field']) . ' = ' . $hit['value']
                : ($fallback ? '未命中任何条件，走默认线' : '无条件线，走第一条出线');
            $steps[] = ['type' => 'condition', 'label' => $label, 'detail' => $detail . ' → ' . _flow_node_label($flow, (string)$picked['target'])];
            $cur = (string)$picked['target'];
            continue;
        } elseif ($type === 'end') {
            $steps[] = ['type' => 'end', 'label' => $label, 'detail' => '模拟结束（真实流程此处通过并生成放行单）'];
            break;
        }

        $edges = $outs[$cur] ?? [];
        if (!$edges) { $steps[] = ['type' => 'error', 'label' => $label, 'detail' => '没有后续连线，流程中断']; break; }
        $cur = (string)$edges[0]['target'];
    }
    if ($guard >= 50) $steps[] = ['type' => 'error', 'label' => '保护终止', 'detail' => '超过 50 步，流程疑似存在环'];

    $ret['msg'] = '测试完成';
    $ret['steps'] = $steps;
    _success($ret);
}

function _flow_advance($flow, $fromNodeId, $rec) {
    $map = _flow_node_map($flow);
    $outs = _flow_out_edges($flow);
    $path = [];
    $ccAdd = []; 
    $cur = (string)$fromNodeId;
    $guard = 0;
    while ($guard++ < 100) {
        $edges = $outs[$cur] ?? [];
        if (!$edges) return ['next' => 'end', 'type' => 'end', 'path' => $path, 'cc_add' => $ccAdd]; 
        $picked = null; $fallback = null;
        $node = $map[$cur] ?? null;
        $type = $node ? (string)$node['type'] : '';
        if ($type === 'condition') {
            foreach ($edges as $e) {
                $data = is_array($e['data'] ?? null) ? $e['data'] : [];
                if (!empty($data['isDefault'])) { $fallback = $e; continue; }
                if (!empty($data['cond']) && _flow_cond_match($data['cond'], $rec)) { $picked = $e; break; }
            }
        } else {
            $picked = $edges[0]; 
        }
        if (!$picked) $picked = $fallback ?: $edges[0];
        $cur = (string)$picked['target'];

        $next = $map[$cur] ?? null;
        if (!$next) return ['next' => 'end', 'type' => 'end', 'path' => $path, 'cc_add' => $ccAdd]; 
        $ntype = (string)$next['type'];
        if ($ntype === 'approval') return ['next' => $cur, 'type' => 'approval', 'path' => $path, 'cc_add' => $ccAdd];
        if ($ntype === 'end') return ['next' => $cur, 'type' => 'end', 'path' => $path, 'cc_add' => $ccAdd];
        if ($ntype === 'cc') {
            $path[] = _flow_node_label($flow, $cur);
            $ccData = is_array($next['data'] ?? null) ? $next['data'] : [];
            foreach ((array)($ccData['admins'] ?? []) as $ccUid) $ccAdd[(int)$ccUid] = (int)$ccUid;
        }
        
    }
    return ['next' => 'end', 'type' => 'end', 'path' => $path, 'cc_add' => $ccAdd]; 
}

function _flow_sign_check($flow, $nodeId, $recordId, $uid) {
    $map = _flow_node_map($flow);
    $node = $map[$nodeId] ?? null;
    if (!$node || (string)$node['type'] !== 'approval') return null;
    $data = is_array($node['data'] ?? null) ? $node['data'] : [];
    $admins = array_values(array_filter(array_map('intval', (array)($data['admins'] ?? []))));
    if (($data['mode'] ?? 'any') !== 'all' || count($admins) < 2) return null; 

    $uid = (int)$uid;
    if (!$uid) return false;
    
    $mine = table('approval_logs')
        ->where("visitor_record_id=" . (int)$recordId . " AND node='" . addslashes($nodeId) . "' AND auditor_id=$uid AND result=2")
        ->count();
    if ($mine > 0) return false;

    $rows = table('approval_logs')
        ->field('DISTINCT auditor_id')
        ->where("visitor_record_id=" . (int)$recordId . " AND node='" . addslashes($nodeId) . "' AND result=2")
        ->select();
    $signedIds = [];
    foreach ((array)$rows as $r) {
        $r = $r instanceof ArrayObject ? $r->getArrayCopy() : (array)$r;
        $signedIds[] = (int)$r['auditor_id'];
    }
    $signed = count(array_intersect($signedIds, $admins)) + 1; 
    $total = count($admins);
    if ($signed >= $total) return null; 

    return [
        'node'  => (string)$nodeId,
        'label' => _flow_node_label($flow, $nodeId),
        'signed' => $signed,
        'total' => $total,
    ];
}

function _flow_by_version($version) {
    $version = (int)$version;
    if ($version <= 0) return null;
    $row = table('approval_flows')->where("version=$version")->find();
    if (!$row) return _flow_current();
    $flow = json_decode((string)$row['flow_json'], true);
    if (!is_array($flow) || empty($flow['nodes'])) return null;
    $flow['_version'] = (int)$row['version'];
    return $flow;
}
