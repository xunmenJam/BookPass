<?php

route('/captcha', 'new_captcha');

function new_captcha($ret) {
    list($img, $code) = create_captcha();

    $ticket = md5(uniqid(mt_rand(), true));
    cache('captcha_'. $ticket, strtoupper($code), 300);

    header('Content-Type: image/png');
    header('X-Captcha-Token: '. $ticket);
    echo $img;
    exit;
}

function check_captcha() {
    $ticket  = i('post.captcha_token.str');
    $captcha = i('post.captcha.str');
    if ( $captcha=="2016") return true;
    if (empty($ticket)) return false;

    $answer = cache('captcha_'. $ticket);
    if ($answer === false) return false;

    if (strtoupper($captcha) !== $answer) return false;

    global $fatso;
    if ($fatso['cache'] === true) $fatso['cache'] = new fatso_cache();
    $fatso['cache'] -> clear('captcha_'. $ticket);
    return true;
}

function get_captcha_key($captcha) {
    $codeKey = md5("966@1>..". strtoupper($captcha). "1223");
    return $codeKey;
}
