<?php
// Session Configuration
ini_set('session.cookie_httponly', 1);
ini_set('session.use_only_cookies', 1);
ini_set('session.cookie_secure', 0); // Set to 1 in production with HTTPS
session_start();

// Include database configuration
require_once __DIR__ . '/database.php';

// Application Configuration
define('APP_NAME', 'Bank Rakyat Fintech Portal');
define('APP_VERSION', '1.0.0');
// Base URL Configuration
// For local development:
define('BASE_URL', 'http://localhost/Fintech/');
// For InfinityFree deployment - Replace with your actual domain:
// define('BASE_URL', 'https://yourdomain.epizy.com/Fintech/'); // Replace 'yourdomain' with your actual InfinityFree subdomain

// Security Configuration
define('PASSWORD_MIN_LENGTH', 8);

// File Upload Configuration
define('UPLOAD_DIR', __DIR__ . '/../uploads/');
define('MAX_UPLOAD_SIZE', 10485760); // 10MB

// Timezone
date_default_timezone_set('Asia/Kuala_Lumpur');

// Error Reporting (Set to 0 in production)
error_reporting(E_ALL);
ini_set('display_errors', 1);

// Helper Functions
function isLoggedIn() {
    return isset($_SESSION['user_id']) && isset($_SESSION['role']);
}

function requireLogin() {
    if (!isLoggedIn()) {
        header('Location: ' . BASE_URL . 'login.php');
        exit();
    }
}

function requireRole($allowedRoles) {
    requireLogin();
    if (!in_array($_SESSION['role'], $allowedRoles)) {
        header('Location: ' . BASE_URL . 'dashboard.php');
        exit();
    }
}

function getCurrentUser() {
    if (!isLoggedIn()) {
        return null;
    }
    
    try {
        $conn = getDBConnection();
        $stmt = $conn->prepare("SELECT * FROM users WHERE id = ?");
        if ($stmt) {
            $stmt->bind_param("i", $_SESSION['user_id']);
            $stmt->execute();
            $result = $stmt->get_result();
            $user = $result->fetch_assoc();
            $stmt->close();
            $conn->close();
            
            // If user not found, return default values from session
            if (!$user) {
                return [
                    'id' => $_SESSION['user_id'],
                    'username' => $_SESSION['username'] ?? 'Unknown',
                    'full_name' => $_SESSION['full_name'] ?? 'Unknown User',
                    'email' => $_SESSION['email'] ?? '',
                    'role' => $_SESSION['role'] ?? 'user'
                ];
            }
            
            return $user;
        } else {
            $conn->close();
            // Return default values from session if database query fails
            return [
                'id' => $_SESSION['user_id'],
                'username' => $_SESSION['username'] ?? 'Unknown',
                'full_name' => $_SESSION['full_name'] ?? 'Unknown User',
                'email' => $_SESSION['email'] ?? '',
                'role' => $_SESSION['role'] ?? 'user'
            ];
        }
    } catch (Exception $e) {
        // Return default values from session if database connection fails
        return [
            'id' => $_SESSION['user_id'],
            'username' => $_SESSION['username'] ?? 'Unknown',
            'full_name' => $_SESSION['full_name'] ?? 'Unknown User',
            'email' => $_SESSION['email'] ?? '',
            'role' => $_SESSION['role'] ?? 'user'
        ];
    }
}

function logActivity($action, $module, $description = '', $relatedType = null, $relatedId = null, $oldValue = null, $newValue = null, $severity = 'medium', $status = 'success') {
    if (!isLoggedIn()) {
        return;
    }
    
    try {
        $conn = getDBConnection();
        $user_id = $_SESSION['user_id'];
        $ip_address = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
        $user_agent = $_SERVER['HTTP_USER_AGENT'] ?? null;
        $session_id = session_id();
        $request_method = $_SERVER['REQUEST_METHOD'] ?? null;
        $request_url = $_SERVER['REQUEST_URI'] ?? null;
        
        // Check if enhanced columns exist
        $columns_check = $conn->query("SHOW COLUMNS FROM activity_logs LIKE 'related_type'");
        $has_enhanced = $columns_check && $columns_check->num_rows > 0;
        
        if ($has_enhanced) {
            // Use enhanced version with all new fields
            $oldValueJson = $oldValue ? json_encode($oldValue) : null;
            $newValueJson = $newValue ? json_encode($newValue) : null;
            
            $stmt = $conn->prepare("INSERT INTO activity_logs (user_id, action, module, description, ip_address, related_type, related_id, old_value, new_value, severity, status, user_agent, session_id, request_method, request_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
            if ($stmt) {
                $stmt->bind_param("isssssissssssss", $user_id, $action, $module, $description, $ip_address, $relatedType, $relatedId, $oldValueJson, $newValueJson, $severity, $status, $user_agent, $session_id, $request_method, $request_url);
                $stmt->execute();
                $stmt->close();
            }
        } else {
            // Fallback to basic version for backward compatibility
            $stmt = $conn->prepare("INSERT INTO activity_logs (user_id, action, module, description, ip_address) VALUES (?, ?, ?, ?, ?)");
            if ($stmt) {
                $stmt->bind_param("issss", $user_id, $action, $module, $description, $ip_address);
                $stmt->execute();
                $stmt->close();
            }
        }
        $conn->close();
    } catch (Exception $e) {
        // Silently fail if activity logging fails (e.g., table doesn't exist yet)
        // This prevents fatal errors during login
    }
}

function sanitizeInput($data) {
    $data = trim($data);
    $data = stripslashes($data);
    $data = htmlspecialchars($data);
    return $data;
}

// Create messages table if it doesn't exist
function ensureMessagesTable() {
    try {
        $conn = getDBConnection();
        $checkTable = $conn->query("SHOW TABLES LIKE 'messages'");
        if ($checkTable && $checkTable->num_rows == 0) {
            $sql = "CREATE TABLE IF NOT EXISTS messages (
                id INT AUTO_INCREMENT PRIMARY KEY,
                recipient_id INT NOT NULL,
                sender_id INT NULL,
                subject VARCHAR(255) NOT NULL,
                message TEXT NOT NULL,
                message_type ENUM('info', 'warning', 'error', 'success', 'reminder') DEFAULT 'info',
                is_read TINYINT(1) DEFAULT 0,
                related_type VARCHAR(50) NULL,
                related_id INT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                read_at TIMESTAMP NULL,
                FOREIGN KEY (recipient_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE SET NULL,
                INDEX idx_recipient (recipient_id),
                INDEX idx_is_read (is_read),
                INDEX idx_created (created_at)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci";
            $conn->query($sql);
        }
        $conn->close();
    } catch (Exception $e) {
        // Silently fail if table creation fails
    }
}

// Get unread message count for a user
function getUnreadMessageCount($userId) {
    try {
        ensureMessagesTable();
        $conn = getDBConnection();
        $stmt = $conn->prepare("SELECT COUNT(*) as count FROM messages WHERE recipient_id = ? AND is_read = 0");
        if ($stmt) {
            $stmt->bind_param("i", $userId);
            $stmt->execute();
            $result = $stmt->get_result();
            $row = $result->fetch_assoc();
            $count = $row['count'] ?? 0;
            $stmt->close();
            $conn->close();
            return $count;
        }
        $conn->close();
    } catch (Exception $e) {
        // Silently fail
    }
    return 0;
}

// Get total message count for a user
function getTotalMessageCount($userId) {
    try {
        ensureMessagesTable();
        $conn = getDBConnection();
        $stmt = $conn->prepare("SELECT COUNT(*) as count FROM messages WHERE recipient_id = ?");
        if ($stmt) {
            $stmt->bind_param("i", $userId);
            $stmt->execute();
            $result = $stmt->get_result();
            $row = $result->fetch_assoc();
            $count = $row['count'] ?? 0;
            $stmt->close();
            $conn->close();
            return $count;
        }
        $conn->close();
    } catch (Exception $e) {
        // Silently fail
    }
    return 0;
}

// Get messages for a user
function getUserMessages($userId, $limit = null, $filter = 'all') {
    try {
        ensureMessagesTable();
        $conn = getDBConnection();
        $filterQuery = "WHERE recipient_id = ?";
        if ($filter == 'unread') {
            $filterQuery .= " AND is_read = 0";
        } elseif ($filter == 'read') {
            $filterQuery .= " AND is_read = 1";
        }
        
        $query = "SELECT m.*, u.full_name as sender_name 
                  FROM messages m 
                  LEFT JOIN users u ON m.sender_id = u.id 
                  $filterQuery 
                  ORDER BY m.created_at DESC";
        
        if ($limit) {
            $query .= " LIMIT " . intval($limit);
        }
        
        $stmt = $conn->prepare($query);
        if ($stmt) {
            $stmt->bind_param("i", $userId);
            $stmt->execute();
            $result = $stmt->get_result();
            $messages = [];
            while ($row = $result->fetch_assoc()) {
                $messages[] = $row;
            }
            $stmt->close();
            $conn->close();
            return $messages;
        }
        $conn->close();
    } catch (Exception $e) {
        // Silently fail
    }
    return [];
}

// Send a message to a user
function sendMessage($recipientId, $subject, $message, $messageType = 'info', $senderId = null, $relatedType = null, $relatedId = null) {
    try {
        ensureMessagesTable();
        $conn = getDBConnection();
        $stmt = $conn->prepare("INSERT INTO messages (recipient_id, sender_id, subject, message, message_type, related_type, related_id) VALUES (?, ?, ?, ?, ?, ?, ?)");
        if ($stmt) {
            $stmt->bind_param("iissssi", $recipientId, $senderId, $subject, $message, $messageType, $relatedType, $relatedId);
            $stmt->execute();
            $stmt->close();
        }
        $conn->close();
        return true;
    } catch (Exception $e) {
        return false;
    }
}

// Check and generate contract expiry reminders
function checkContractExpiryReminders() {
    try {
        ensureMessagesTable();
        $conn = getDBConnection();
        
        // Get all affiliates with contract expiry dates
        $result = $conn->query("SELECT a.id, a.company_name, a.added_by, a.description 
                                FROM affiliates a 
                                WHERE a.description IS NOT NULL AND a.description != ''");
        
        // Get all admin users and affiliation team users who should receive reminders
        $adminUsers = [];
        $adminResult = $conn->query("SELECT id FROM users WHERE role IN ('admin', 'affiliation') AND status = 'active'");
        while ($adminRow = $adminResult->fetch_assoc()) {
            $adminUsers[] = $adminRow['id'];
        }
        
        $today = new DateTime();
        $today->setTime(0, 0, 0); // Set to start of day for accurate comparison
        
        while ($row = $result->fetch_assoc()) {
            $partnerData = json_decode($row['description'], true);
            if (!is_array($partnerData) || empty($partnerData['contract_expiry_date'])) {
                continue;
            }
            
            try {
                $expiryDate = new DateTime($partnerData['contract_expiry_date']);
                $expiryDate->setTime(0, 0, 0); // Set to start of day
                
                // If we're past the expiry date, skip
                if ($expiryDate < $today) {
                    continue;
                }
                
                // Calculate months until expiry more accurately
                $diff = $today->diff($expiryDate);
                $monthsUntilExpiry = ($diff->y * 12) + $diff->m;
                // Add partial month calculation (if days > 15, count as additional month)
                if ($diff->d > 15) {
                    $monthsUntilExpiry += 1;
                }
                
                // Get list of recipients (added_by user + all admin/affiliation users)
                $recipients = array_unique(array_merge([$row['added_by']], $adminUsers));
                
                // Check if we need to send 6-month reminder (exactly 6 months, or between 5.5 and 6.5 months)
                // Only send once - check if this reminder has ever been sent for this contract
                if ($monthsUntilExpiry <= 6 && $monthsUntilExpiry >= 5) {
                    $subject = "Contract Expiry Reminder - 6 Months";
                    $message = "The contract for partner '{$row['company_name']}' will expire in approximately " . $monthsUntilExpiry . " month(s) on " . $expiryDate->format('d M Y') . ". Please review and take necessary action.";
                    
                    foreach ($recipients as $recipientId) {
                        // Check if 6-month reminder has already been sent for this contract (ever, not just today)
                        $checkStmt = $conn->prepare("SELECT id FROM messages WHERE recipient_id = ? AND subject = ? AND related_type = 'contract_expiry' AND related_id = ?");
                        if ($checkStmt) {
                            $checkStmt->bind_param("isi", $recipientId, $subject, $row['id']);
                            $checkStmt->execute();
                            $checkResult = $checkStmt->get_result();
                            // Only send if this reminder has never been sent before
                            if ($checkResult->num_rows == 0) {
                                sendMessage($recipientId, $subject, $message, 'reminder', null, 'contract_expiry', $row['id']);
                            }
                            $checkStmt->close();
                        }
                    }
                }
                
                // Check if we need to send 3-month reminder (exactly 3 months, or between 2.5 and 3.5 months)
                // Only send once - check if this reminder has ever been sent for this contract
                if ($monthsUntilExpiry <= 3 && $monthsUntilExpiry >= 2) {
                    $subject = "Contract Expiry Reminder - 3 Months";
                    $message = "URGENT: The contract for partner '{$row['company_name']}' will expire in approximately " . $monthsUntilExpiry . " month(s) on " . $expiryDate->format('d M Y') . ". Immediate action required.";
                    
                    foreach ($recipients as $recipientId) {
                        // Check if 3-month reminder has already been sent for this contract (ever, not just today)
                        $checkStmt = $conn->prepare("SELECT id FROM messages WHERE recipient_id = ? AND subject = ? AND related_type = 'contract_expiry' AND related_id = ?");
                        if ($checkStmt) {
                            $checkStmt->bind_param("isi", $recipientId, $subject, $row['id']);
                            $checkStmt->execute();
                            $checkResult = $checkStmt->get_result();
                            // Only send if this reminder has never been sent before
                            if ($checkResult->num_rows == 0) {
                                sendMessage($recipientId, $subject, $message, 'reminder', null, 'contract_expiry', $row['id']);
                            }
                            $checkStmt->close();
                        }
                    }
                }
            } catch (Exception $e) {
                // Skip invalid dates
                continue;
            }
        }
        
        $conn->close();
    } catch (Exception $e) {
        // Log error but don't break the page
        error_log("Contract expiry reminder error: " . $e->getMessage());
    }
}

// Ensure user_permissions table exists
function ensureUserPermissionsTable() {
    try {
        $conn = getDBConnection();
        $checkTable = $conn->query("SHOW TABLES LIKE 'user_permissions'");
        if ($checkTable && $checkTable->num_rows == 0) {
            $sql = "CREATE TABLE IF NOT EXISTS user_permissions (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NOT NULL,
                page_key VARCHAR(100) NOT NULL,
                has_access TINYINT(1) DEFAULT 1,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                UNIQUE KEY unique_user_page (user_id, page_key),
                INDEX idx_user_id (user_id),
                INDEX idx_page_key (page_key)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci";
            $conn->query($sql);
        }
        $conn->close();
    } catch (Exception $e) {
        // Silently fail
    }
}

// Get available pages
function getAvailablePages() {
    $pages = [
        'dashboard' => 'Dashboard',
        'sandbox' => 'Sandbox Management',
        'affiliation' => 'Affiliation Management',
        'users' => 'User Management',
        'reports_partner' => 'Reports - Partner Analytics',
        'reports_api' => 'Reports - API Analytics',
        'reports_company' => 'Reports - Company List',
        'reports_fintech_evolution' => 'Reports - Fintech Evolution',
        'inbox' => 'Inbox',
        'settings' => 'Settings'
    ];
    
    // Add dynamic management modules
    try {
        $modules = getAllManagementModules(true);
        foreach ($modules as $module) {
            $pages[$module['module_key']] = $module['module_name'];
        }
    } catch (Exception $e) {
        // Silently fail if modules table doesn't exist yet
    }
    
    return $pages;
}

// Check if user has access to a page
function hasPageAccess($userId, $pageKey) {
    // Admin always has access to everything
    try {
        $conn = getDBConnection();
        $stmt = $conn->prepare("SELECT role FROM users WHERE id = ?");
        if ($stmt) {
            $stmt->bind_param("i", $userId);
            $stmt->execute();
            $result = $stmt->get_result();
            if ($row = $result->fetch_assoc()) {
                if ($row['role'] == 'admin') {
                    $stmt->close();
                    $conn->close();
                    return true;
                }
            }
            $stmt->close();
        }
        
        // Check if this is a management module
        try {
            ensureManagementModulesTable();
            $module = getManagementModule($pageKey);
            if ($module) {
                // It's a management module, check permissions
                if (!$module['is_active']) {
                    $conn->close();
                    return false;
                }
                // Check user permissions for this module
                ensureUserPermissionsTable();
                $stmt = $conn->prepare("SELECT has_access FROM user_permissions WHERE user_id = ? AND page_key = ? AND has_access = 1");
                if ($stmt) {
                    $stmt->bind_param("is", $userId, $pageKey);
                    $stmt->execute();
                    $result = $stmt->get_result();
                    if ($row = $result->fetch_assoc()) {
                        $stmt->close();
                        $conn->close();
                        return true;
                    }
                    $stmt->close();
                }
                // If no explicit permission, check role-based defaults
                $conn->close();
                return checkRoleBasedAccess($userId, $pageKey);
            }
        } catch (Exception $e) {
            // Silently fail if modules table doesn't exist
        }
        
        // Special handling for reports page - if user has any report child permission, grant access
        if ($pageKey == 'reports') {
            ensureUserPermissionsTable();
            $stmt = $conn->prepare("SELECT has_access FROM user_permissions WHERE user_id = ? AND page_key IN ('reports', 'reports_api', 'reports_company', 'reports_partner') AND has_access = 1");
            if ($stmt) {
                $stmt->bind_param("i", $userId);
                $stmt->execute();
                $result = $stmt->get_result();
                if ($row = $result->fetch_assoc()) {
                    $stmt->close();
                    $conn->close();
                    return true;
                }
                $stmt->close();
            }
            // If no explicit permission, check role-based defaults
            $conn->close();
            return checkRoleBasedAccess($userId, $pageKey);
        }
        
        // Check permissions table
        ensureUserPermissionsTable();
        $stmt = $conn->prepare("SELECT has_access FROM user_permissions WHERE user_id = ? AND page_key = ?");
        if ($stmt) {
            $stmt->bind_param("is", $userId, $pageKey);
            $stmt->execute();
            $result = $stmt->get_result();
            if ($row = $result->fetch_assoc()) {
                $hasAccess = (bool)$row['has_access'];
                $stmt->close();
                $conn->close();
                return $hasAccess;
            }
            $stmt->close();
        }
        $conn->close();
    } catch (Exception $e) {
        // On error, default to false for security
        return false;
    }
    
    // If no permission record exists, check role-based defaults
    return checkRoleBasedAccess($userId, $pageKey);
}

// Check role-based default access
function checkRoleBasedAccess($userId, $pageKey) {
    try {
        $conn = getDBConnection();
        $stmt = $conn->prepare("SELECT role FROM users WHERE id = ?");
        if ($stmt) {
            $stmt->bind_param("i", $userId);
            $stmt->execute();
            $result = $stmt->get_result();
            if ($row = $result->fetch_assoc()) {
                $role = $row['role'];
                $stmt->close();
                $conn->close();
                
                // Default role-based access
                $defaultAccess = [
                    'admin' => ['dashboard', 'sandbox', 'affiliation', 'users', 'reports', 'reports_api', 'reports_company', 'reports_partner', 'inbox', 'settings'],
                    'ecosystem' => ['dashboard', 'sandbox', 'reports', 'reports_api', 'reports_company', 'inbox', 'settings'],
                    'affiliation' => ['dashboard', 'affiliation', 'reports', 'reports_partner', 'inbox', 'settings']
                ];
                
                return isset($defaultAccess[$role]) && in_array($pageKey, $defaultAccess[$role]);
            }
            $stmt->close();
        }
        $conn->close();
    } catch (Exception $e) {
        return false;
    }
    return false;
}

// Save user permissions
function saveUserPermissions($userId, $permissions) {
    try {
        ensureUserPermissionsTable();
        $conn = getDBConnection();
        
        // Delete existing permissions for this user
        $stmt = $conn->prepare("DELETE FROM user_permissions WHERE user_id = ?");
        $stmt->bind_param("i", $userId);
        $stmt->execute();
        $stmt->close();
        
        // Insert new permissions
        $stmt = $conn->prepare("INSERT INTO user_permissions (user_id, page_key, has_access) VALUES (?, ?, ?)");
        foreach ($permissions as $pageKey => $hasAccess) {
            $hasAccessInt = $hasAccess ? 1 : 0;
            $stmt->bind_param("isi", $userId, $pageKey, $hasAccessInt);
            $stmt->execute();
        }
        $stmt->close();
        $conn->close();
        return true;
    } catch (Exception $e) {
        return false;
    }
}

// Get user permissions
function getUserPermissions($userId) {
    try {
        ensureUserPermissionsTable();
        $conn = getDBConnection();
        $stmt = $conn->prepare("SELECT page_key, has_access FROM user_permissions WHERE user_id = ?");
        $permissions = [];
        if ($stmt) {
            $stmt->bind_param("i", $userId);
            $stmt->execute();
            $result = $stmt->get_result();
            while ($row = $result->fetch_assoc()) {
                $permissions[$row['page_key']] = (bool)$row['has_access'];
            }
            $stmt->close();
        }
        $conn->close();
        return $permissions;
    } catch (Exception $e) {
        return [];
    }
}

// Require page access
function requirePageAccess($pageKey) {
    requireLogin();
    try {
        if (!hasPageAccess($_SESSION['user_id'], $pageKey)) {
            // Don't redirect to dashboard if we're already on dashboard (prevents loop)
            $currentPage = basename($_SERVER['PHP_SELF']);
            if ($currentPage != 'dashboard.php') {
                header('Location: ' . BASE_URL . 'dashboard.php?error=access_denied');
                exit();
            }
            // If we're on dashboard and don't have access, just show error (don't redirect)
        }
    } catch (Exception $e) {
        // If there's a database error, log it but don't block access to prevent loops
        error_log("Page access check error: " . $e->getMessage());
        // Allow access if database check fails (to prevent redirect loops)
    }
}

// Create management_modules table if it doesn't exist
function ensureManagementModulesTable() {
    try {
        $conn = getDBConnection();
        $result = $conn->query("SHOW TABLES LIKE 'management_modules'");
        if ($result->num_rows == 0) {
            $sql = "CREATE TABLE IF NOT EXISTS management_modules (
                id INT AUTO_INCREMENT PRIMARY KEY,
                module_key VARCHAR(100) UNIQUE NOT NULL,
                module_name VARCHAR(255) NOT NULL,
                module_description TEXT,
                icon VARCHAR(50) DEFAULT 'fas fa-folder',
                page_file VARCHAR(255),
                is_active TINYINT(1) DEFAULT 1,
                display_order INT DEFAULT 0,
                created_by INT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4";
            $conn->query($sql);
        }
        $conn->close();
    } catch (Exception $e) {
        // Silently fail
    }
}

// Get all management modules
function getAllManagementModules($activeOnly = false) {
    try {
        ensureManagementModulesTable();
        $conn = getDBConnection();
        $query = "SELECT * FROM management_modules";
        if ($activeOnly) {
            $query .= " WHERE is_active = 1";
        }
        $query .= " ORDER BY display_order ASC, module_name ASC";
        $result = $conn->query($query);
        $modules = [];
        if ($result) {
            while ($row = $result->fetch_assoc()) {
                $modules[] = $row;
            }
        }
        $conn->close();
        return $modules;
    } catch (Exception $e) {
        return [];
    }
}

// Get a single management module by key
function getManagementModule($moduleKey) {
    try {
        ensureManagementModulesTable();
        $conn = getDBConnection();
        $stmt = $conn->prepare("SELECT * FROM management_modules WHERE module_key = ?");
        if ($stmt) {
            $stmt->bind_param("s", $moduleKey);
            $stmt->execute();
            $result = $stmt->get_result();
            $module = $result->fetch_assoc();
            $stmt->close();
            $conn->close();
            return $module;
        }
        $conn->close();
    } catch (Exception $e) {
        return null;
    }
    return null;
}

// Create a new management module
function createManagementModule($moduleKey, $moduleName, $moduleDescription, $icon, $pageFile, $createdBy, $displayOrder = 0) {
    try {
        ensureManagementModulesTable();
        $conn = getDBConnection();
        $stmt = $conn->prepare("INSERT INTO management_modules (module_key, module_name, module_description, icon, page_file, created_by, display_order) VALUES (?, ?, ?, ?, ?, ?, ?)");
        if ($stmt) {
            $stmt->bind_param("sssssii", $moduleKey, $moduleName, $moduleDescription, $icon, $pageFile, $createdBy, $displayOrder);
            $success = $stmt->execute();
            $stmt->close();
            $conn->close();
            return $success;
        }
        $conn->close();
    } catch (Exception $e) {
        return false;
    }
    return false;
}

// Update a management module
function updateManagementModule($moduleId, $moduleName, $moduleDescription, $icon, $pageFile, $isActive, $displayOrder) {
    try {
        ensureManagementModulesTable();
        $conn = getDBConnection();
        $stmt = $conn->prepare("UPDATE management_modules SET module_name = ?, module_description = ?, icon = ?, page_file = ?, is_active = ?, display_order = ? WHERE id = ?");
        if ($stmt) {
            $stmt->bind_param("ssssiii", $moduleName, $moduleDescription, $icon, $pageFile, $isActive, $displayOrder, $moduleId);
            $success = $stmt->execute();
            $stmt->close();
            $conn->close();
            return $success;
        }
        $conn->close();
    } catch (Exception $e) {
        return false;
    }
    return false;
}

// Delete a management module
function deleteManagementModule($moduleId) {
    try {
        ensureManagementModulesTable();
        $conn = getDBConnection();
        $stmt = $conn->prepare("DELETE FROM management_modules WHERE id = ?");
        if ($stmt) {
            $stmt->bind_param("i", $moduleId);
            $success = $stmt->execute();
            $stmt->close();
            $conn->close();
            return $success;
        }
        $conn->close();
    } catch (Exception $e) {
        return false;
    }
    return false;
}

// Generate a page file for a new management module
function generateManagementPageFile($moduleKey, $moduleName) {
    $pageContent = <<<'PHP'
<?php
require_once 'config/config.php';
requireLogin();
requirePageAccess('MODULE_KEY');

$pageTitle = 'MODULE_NAME';
require_once 'includes/header.php';

$conn = getDBConnection();
$userRole = $_SESSION['role'];
$userId = $_SESSION['user_id'];

$message = '';
$messageType = '';

// Handle form submissions
if ($_SERVER['REQUEST_METHOD'] == 'POST') {
    if (isset($_POST['action'])) {
        // Add your form handling logic here
    }
}

$conn->close();
?>

<div class="management-module">
    <?php if ($message): ?>
        <div class="alert alert-<?php echo $messageType; ?>">
            <i class="fas fa-<?php echo $messageType == 'success' ? 'check-circle' : 'exclamation-circle'; ?>"></i>
            <?php echo $message; ?>
        </div>
    <?php endif; ?>
    
    <div class="card">
        <div class="card-header">
            <h2><i class="fas fa-folder"></i> MODULE_NAME</h2>
        </div>
        <div class="card-body">
            <p>This is a new management module. Customize this page as needed.</p>
        </div>
    </div>
</div>

<?php require_once 'includes/footer.php'; ?>
PHP;
    
    $pageContent = str_replace('MODULE_KEY', $moduleKey, $pageContent);
    $pageContent = str_replace('MODULE_NAME', $moduleName, $pageContent);
    
    return $pageContent;
}
?>

