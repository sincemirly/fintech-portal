<?php
// Redirect to login if not logged in, otherwise to dashboard
require_once 'config/config.php';

if (isLoggedIn()) {
    header('Location: ' . BASE_URL . 'dashboard.php');
    exit();
} else {
    header('Location: ' . BASE_URL . 'login.php');
    exit();
}
?>
