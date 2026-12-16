<?php

route('/client/test', 'client_test');
route('/client/dashboard_stats', 'client_dashboard_stats');
route('/client/home_data', 'client_home_data');

function client_test($ret) {
    $ret['msg'] = '连通测试成功';
    $ret['data'] = [
        'timestamp' => time()
    ];
    _success($ret);
}

function client_dashboard_stats($ret) {

    $empCount = emp_query(0)->count();

    $pendingCount = emp_query(1)->count();

    $todayStart = strtotime(date('Y-m-d'));
    $todayEnd = $todayStart + 86400;
    $visitorCount = table('visitor_records')->where("resv_visit_ts>=$todayStart AND resv_visit_ts<$todayEnd")->count();

    $pendingAudit = table('visitor_records')->where("status=0")->count();

    $pendingEntry = table('visitor_records')->where("resv_visit_ts>=$todayStart AND resv_visit_ts<$todayEnd AND (entry_ts IS NULL OR entry_ts=0)")->count();

    $totalVisitors = table('visitor_records')->where("status>=1")->count();

    $waitingLeave = table('visitor_records')->where("entry_ts>0 AND (exit_ts IS NULL OR exit_ts=0)")->count();

    $now = time();
    $overdueNoEntry = table('visitor_records')->where("status=1 AND resv_visit_ts<$now")->count();

    $overdueNoExit = table('visitor_records')->where("status=2 AND resv_depart_ts>0 AND resv_depart_ts<$now")->count();

    $ret['data'] = [
        'emp_count' => $empCount,
        'pending_count' => $pendingCount,
        'visitor_count' => $visitorCount,
        'pending_audit' => $pendingAudit,
        'pending_entry' => $pendingEntry,
        'total_visitors' => $totalVisitors,
        'waiting_leave' => $waitingLeave,
        'overdue_no_entry' => $overdueNoEntry,
        'overdue_no_exit' => $overdueNoExit,
    ];
    _success($ret);
}

function client_recent_records($ret) {
    $rows = table('visitor_records')
        ->where("entry_ts>0 OR exit_ts>0")
        ->order("GREATEST(COALESCE(entry_ts,0), COALESCE(exit_ts,0)) DESC")
        ->limit(10)
        ->select();

    $list = [];
    foreach ($rows as $row) {
        $exitTs = (int)$row['exit_ts'];
        $entryTs = (int)$row['entry_ts'];

        if ($exitTs > 0 && $exitTs >= $entryTs) {
            $direction = 'out';
            $recentTs = $exitTs;
        } else {
            $direction = 'in';
            $recentTs = $entryTs;
        }

        $status = $exitTs > 0 ? 'success' : 'pending';

        $list[] = [
            'id'            => (int)$row['id'],
            'visitor_name'  => $row['visitor_name'],
            'visit_reason'  => $row['visit_reason'] ?? '',
            'direction'     => $direction,
            'time'          => date('m-d H:i', $recentTs),
            'type'          => 'qr',
            'status'        => $status,
        ];
    }

    $ret['data'] = ['list' => $list];
    _success($ret);
}

function client_home_data($ret) {
    $now = time();
    $todayStart = strtotime(date('Y-m-d'));
    $todayEnd = $todayStart + 86400;

    $empCount = emp_query(0)->count();
    $pendingCount = emp_query(1)->count();
    $visitorCount = table('visitor_records')->where("resv_visit_ts>=$todayStart AND resv_visit_ts<$todayEnd")->count();
    $pendingEntry = table('visitor_records')->where("resv_visit_ts>=$todayStart AND resv_visit_ts<$todayEnd AND (entry_ts IS NULL OR entry_ts=0)")->count();
    $waitingLeave = table('visitor_records')->where("entry_ts>0 AND (exit_ts IS NULL OR exit_ts=0)")->count();
    $overdueNoExit = table('visitor_records')->where("status=2 AND resv_depart_ts>0 AND resv_depart_ts<$now")->count();

    $stats = [
        'visitor_count'  => $visitorCount,
        'pending_entry'  => $pendingEntry,
        'waiting_leave'  => $waitingLeave,
        'overdue_no_exit' => $overdueNoExit,
        'emp_count'      => $empCount,
        'pending_count'  => $pendingCount,
    ];

    $ret['data'] = [
        'stats'   => $stats,
    ];
    _success($ret);
}
