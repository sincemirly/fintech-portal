<?php
// Database Configuration for Local Development
define('DB_HOST', 'localhost');
define('DB_USER', 'root');
define('DB_PASS', '');
define('DB_NAME', 'bank_rakyat_fintech'); // Changed to match install_database.php default

// Database Configuration for InfinityFree Deployment (commented out)
// IMPORTANT: Replace these placeholder values with your actual InfinityFree credentials
// define('DB_HOST', 'sqlXXX.infinityfree.com'); // Replace with your InfinityFree hostname (e.g., sql123.infinityfree.com)
// define('DB_USER', 'epiz_123456');            // Replace with your InfinityFree database username
// define('DB_PASS', 'your_password');          // Replace with your InfinityFree database password
// define('DB_NAME', 'epiz_123456_my_system');   // Replace with your InfinityFree database name

// Create database connection
function getDBConnection() {
    try {
        $conn = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);
        
        if ($conn->connect_error) {
            // Check if it's just that the database doesn't exist
            if ($conn->connect_errno == 1049) {
                throw new Exception("Database '" . DB_NAME . "' does not exist. Please run install_database.php first.");
            }
            throw new Exception("Connection failed: " . $conn->connect_error);
        }
        
        $conn->set_charset("utf8mb4");
        return $conn;
    } catch (Exception $e) {
        // For development, show error. In production, log it instead.
        if (defined('APP_ENV') && APP_ENV === 'production') {
            error_log("Database connection error: " . $e->getMessage());
            throw new Exception("Database connection error. Please contact administrator.");
        } else {
            throw new Exception("Database connection error: " . $e->getMessage());
        }
    }
}
?>

