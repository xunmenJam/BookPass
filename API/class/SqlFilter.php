<?php

function SqlFilter($opt) {
    
    try {
        $opt = base64_decode($opt);
        $data = json_decode($opt, true);
    } catch (\Exception $e) {
        logs("SqlFilter 解析 JSON 失败: ". $e->getMessage());
        return false;
    }

    if (!$data || !isset($data['where']))  return false;

    
    $allowed_ops = ['=', '<>', '>', '>=', '<', '<=', 'LIKE', 'IN'];
    
    
    
    $grouped_conditions = [];

    
    foreach ($data['where'] as $col => $rule) {
        
        
        
        if (!preg_match('/^[a-zA-Z0-9_]+$/', $col)) {
            continue; 
        }

        
        $op = strtoupper($rule['op']);
        if (!in_array($op, $allowed_ops)) {
            continue;
        }

        
        $val = $rule['val'];
        $safe_val_str = '';

        if ($op === 'IN') {
            
            $val_arr = explode(',', $val);
            $clean_arr = [];
            foreach ($val_arr as $v) {
                
                $clean_arr[] = "'" . addslashes(trim($v)) . "'";
            }
            
            if (empty($clean_arr)) {
                $safe_val_str = "(NULL)";
            } else {
                $safe_val_str = "(" . implode(',', $clean_arr) . ")";
            }
        } elseif ($op === 'LIKE') {
            
            $safe_val_str = "'%" . addslashes($val) . "%'";
        } else {
            
            $safe_val_str = "'" . addslashes($val) . "'";
        }

        
        $sql_part = "`{$col}` {$op} {$safe_val_str}";

        
        $group_id = isset($rule['group']) ? $rule['group'] : '1';
        $grouped_conditions[$group_id][] = $sql_part;
    }

    
    $group_sqls = [];

    foreach ($grouped_conditions as $gid => $conditions) {
        if (empty($conditions)) continue;

        
        $logic = 'AND';
        if (isset($data['group']) && isset($data['group'][$gid])) {
            $config_logic = strtoupper($data['group'][$gid]);
            if (in_array($config_logic, ['AND', 'OR'])) {
                $logic = $config_logic;
            }
        }

        
        $inner_sql = implode(" {$logic} ", $conditions);
        
        
        $group_sqls[] = "({$inner_sql})";
    }

    
    
    $whereSql = implode(' AND ', $group_sqls);

    return $whereSql;
}
























