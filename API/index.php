<?php


require_once 'config.php';
require_once 'fatso.php';
$logs = [];
header('Content-Type: application/json');


if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

$fatso['base']->_eeh_func = function ($message) { 
    $ret = ['code' => -1, 'msg' => $message];
    $json = json_encode($ret);
    echo $json;
    exit();
};

$uri = explode('?', strtolower($_SERVER["REQUEST_URI"]));
$uri = $uri[0];
$uri = preg_replace('~/(?=/)~', '', $uri);

$controllers = [];
function route(string $uri, $fun) {
    global $controllers;
    $controllers[] = ['uri' => $uri, 'func' => $fun];
}


$classFiles = glob('class/*.php');
foreach ($classFiles as $file) {
    include "$file";
}


$funcIterator = new RecursiveIteratorIterator(
    new RecursiveDirectoryIterator('func', FilesystemIterator::SKIP_DOTS)
);
$underscoreFiles = [];
$regularFiles = [];
foreach ($funcIterator as $file) {
    if ($file->isFile() && $file->getExtension() === 'php') {
        $filename = $file->getBasename(); 
        $pathname = $file->getPathname(); 
        if (strpos($filename, '_') === 0) {
            $underscoreFiles[] = $pathname;
        } else {
            $regularFiles[] = $pathname;
        }
    }
}
$sortedFiles = array_merge($underscoreFiles, $regularFiles);
foreach ($sortedFiles as $file) {
    include $file;
}


$ret = ["code" => 0, "data" => [], "uri" => $uri];
$matched = false;
foreach ($controllers as $controller) {
    $pattern = $controller['uri'];
    $pattern = str_replace('/', '\/', strtolower($pattern));
    $pattern = "/^" . $pattern . "$/J";
    $b = preg_match($pattern, $uri, $match);
    if ($b) {
        $matched = true;
        
        
        
        if (is_array($controller['func'])){
            foreach ($controller['func'] as $func) {
                call_user_func($func, $ret);
            }
        }
        else {
            call_user_func($controller['func'], $ret);
        }
        break;
    }
}

if (!$matched) {
    _son(['code' => -1, 'msg' => '接口不存在: ' . $uri]);
}

_son($ret);
exit();