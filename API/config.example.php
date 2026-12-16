<?php

$DEBUG = false;

define('DEVICE_SN', "YOUR_DEVICE_SN");
define('DS', DIRECTORY_SEPARATOR);
date_default_timezone_set('Asia/Shanghai');
define('Allow_Origin', 'http://your-domain-or-ip:5199');

$debug_Full_Line = false;

$is_ajax = true;

$log_save_path = 'logs/';

$cache_type = 'file';

$cache_save_path = 'cache/runtime/';

$cache_clear = false;

$redis = [
    'host' => '127.0.0.1',
    'port' => '6379',
    'password' => ''
];

$view_ext = '.html';

$view_path = 'template/';

$view_cache_path = 'cache/temp/';

$sql_cache_clear = true;

$mysql = [
    'DB' => [
        'host' => 'p:127.0.0.1',
        'port' => '3306',
        'user' => 'YOUR_DB_USER',
        'pass' => 'YOUR_DB_PASSWORD',
        'name' => 'bookpass',
        'charset' => 'utf8mb4',
        'schema' => 'cache/schema/',
        'model' => 'model/',
    ],
];
