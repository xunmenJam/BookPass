<?php
$target = 'dist/index.php';
file_put_contents($target, "<?php require_once 'config.php';\n");
save2fatso('fatso.php');
save2fatso('dist/step1.php');

$classFiles = glob('class/*.php');
foreach ($classFiles as $file) {
    save2fatso($file);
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
    save2fatso($file);
}

save2fatso('dist/step2.php');

function save2fatso($path){
    global $target;
    $codes = php_strip_whitespace($path);
    
    $codes = preg_replace('/^\<\?php/', '', $codes);
    file_put_contents($target, $codes, FILE_APPEND);
    
}