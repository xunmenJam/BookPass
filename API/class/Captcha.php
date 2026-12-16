<?php
function create_captcha() {
    
    $width = 130;       
    $height = 50;       
    $length = 4;        
    $fontSize = 20;     

    
    
    $fontFile = ROOT . 'captcha.ttf';

    
    if (!file_exists($fontFile)) {
        
        
        die("错误：未找到字体文件 " . $fontFile . "，请上传一个 ttf 文件。");
    }

    
    $charset = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    $code = '';

    

    
    $len = strlen($charset) - 1;
    for ($i = 0; $i < $length; $i++) {
        $code .= $charset[mt_rand(0, $len)];
    }

    
    if (!extension_loaded('gd')) die("GD library is not enabled.");
    $image = imagecreatetruecolor($width, $height);

    
    $bgColor = imagecolorallocate($image, 255, 255, 255);
    imagefill($image, 0, 0, $bgColor);

    
    
    for ($i = 0; $i < 100; $i++) {
        $color = imagecolorallocate($image, mt_rand(150, 220), mt_rand(150, 220), mt_rand(150, 220));
        imagesetpixel($image, mt_rand(0, $width), mt_rand(0, $height), $color);
    }
    
    for ($i = 0; $i < 3; $i++) {
        $color = imagecolorallocate($image, mt_rand(180, 220), mt_rand(180, 220), mt_rand(180, 220));
        imageline($image, mt_rand(0, $width), mt_rand(0, $height), mt_rand(0, $width), mt_rand(0, $height), $color);
    }

    
    
    $step = $width / $length;

    for ($i = 0; $i < $length; $i++) {
        
        $textColor = imagecolorallocate($image, mt_rand(20, 100), mt_rand(20, 100), mt_rand(20, 100));

        
        $angle = mt_rand(-20, 20);

        
        
        $x = ($i * $step) + ($step / 4) + mt_rand(0, 5);

        
        $y = $height * 0.75 + mt_rand(-3, 3);

        
        
        imagettftext($image, $fontSize, $angle, (int)$x, (int)$y, $textColor, $fontFile, $code[$i]);
    }

    
    ob_start();
    imagepng($image);
    $imageData = ob_get_clean();
    imagedestroy($image);

    
    return [$imageData, $code];
}







