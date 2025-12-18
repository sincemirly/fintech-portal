// Bank Rakyat Fintech Portal - Main JavaScript

// CRITICAL: Force page titles to be completely static - SIMPLE VERSION
(function() {
    function applyStaticStyles() {
        const pageTitles = document.querySelectorAll('.page-title, h1.page-title, h2.page-title, .top-bar h1, .top-bar .page-title, .top-bar-left h1, .top-bar-left .page-title, header h1, header .page-title');
        
        pageTitles.forEach(function(title) {
            // Apply static styles only once
            if (!title.dataset.staticApplied) {
                title.style.animation = 'none';
                title.style.transition = 'none';
                title.style.transform = 'none';
                title.style.opacity = '1';
                title.style.visibility = 'visible';
                title.style.willChange = 'auto';
                title.dataset.staticApplied = 'true';
                
                // Remove animation classes
                title.classList.remove('animate', 'fade-in', 'slide-in', 'fadeIn', 'slideIn', 'animated', 'typing', 'typewriter');
            }
        });
    }
    
    // Run once when DOM is ready
    if (document.readyState === 'complete' || document.readyState === 'interactive') {
        applyStaticStyles();
    } else {
        document.addEventListener('DOMContentLoaded', applyStaticStyles);
    }
})();

document.addEventListener('DOMContentLoaded', function() {
    // Menu toggle for mobile
    const menuToggle = document.getElementById('menuToggle');
    const sidebar = document.querySelector('.sidebar');
    
    if (menuToggle) {
        menuToggle.addEventListener('click', function() {
            sidebar.classList.toggle('active');
        });
    }
    
    // Close sidebar when clicking outside on mobile
    document.addEventListener('click', function(event) {
        if (window.innerWidth <= 768) {
            if (!sidebar.contains(event.target) && !menuToggle.contains(event.target)) {
                sidebar.classList.remove('active');
            }
        }
    });
    
    // Auto-hide alerts after 5 seconds
    const alerts = document.querySelectorAll('.alert');
    alerts.forEach(function(alert) {
        setTimeout(function() {
            alert.style.transition = 'none';
            alert.style.opacity = '0';
            setTimeout(function() {
                alert.remove();
            }, 500);
        }, 5000);
    });
    
    // Form validation
    const forms = document.querySelectorAll('form');
    forms.forEach(function(form) {
        form.addEventListener('submit', function(event) {
            const requiredFields = form.querySelectorAll('[required]');
            let isValid = true;
            
            requiredFields.forEach(function(field) {
                if (!field.value.trim()) {
                    isValid = false;
                    field.style.borderColor = '#ef4444';
                } else {
                    field.style.borderColor = '#ddd';
                }
            });
            
            if (!isValid) {
                event.preventDefault();
                alert('Please fill in all required fields.');
            }
        });
    });
    
    // Password confirmation validation
    const passwordForms = document.querySelectorAll('form[action*="change_password"]');
    passwordForms.forEach(function(form) {
        const newPassword = form.querySelector('#new_password');
        const confirmPassword = form.querySelector('#confirm_password');
        
        if (newPassword && confirmPassword) {
            confirmPassword.addEventListener('input', function() {
                if (newPassword.value !== confirmPassword.value) {
                    confirmPassword.setCustomValidity('Passwords do not match');
                    confirmPassword.style.borderColor = '#ef4444';
                } else {
                    confirmPassword.setCustomValidity('');
                    confirmPassword.style.borderColor = '#ddd';
                }
            });
        }
    });
    
    // Table row hover effects
    const tableRows = document.querySelectorAll('.data-table tbody tr');
    tableRows.forEach(function(row) {
        row.addEventListener('mouseenter', function() {
            this.style.backgroundColor = '#f9fafb';
        });
        row.addEventListener('mouseleave', function() {
            this.style.backgroundColor = '';
        });
    });
    
    // Confirm delete actions
    const deleteForms = document.querySelectorAll('form[onsubmit*="confirm"]');
    deleteForms.forEach(function(form) {
        form.addEventListener('submit', function(event) {
            if (!confirm('Are you sure you want to perform this action?')) {
                event.preventDefault();
            }
        });
    });
    
    // Auto-resize textareas
    const textareas = document.querySelectorAll('textarea');
    textareas.forEach(function(textarea) {
        textarea.addEventListener('input', function() {
            this.style.height = 'auto';
            this.style.height = (this.scrollHeight) + 'px';
        });
    });
});

// Export data function (placeholder)
function exportData(type) {
    // This would typically make an AJAX call to an export endpoint
    console.log('Exporting ' + type + ' data...');
    alert('Export functionality would generate a ' + type + ' report.\nThis feature can be enhanced with server-side export libraries like PhpSpreadsheet or TCPDF.');
}

// Utility function to format numbers
function formatNumber(num) {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

// Utility function to format dates
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

// Prevent modals from closing when clicking outside (backdrop)
// Modals can only be closed by clicking X or Cancel button
(function() {
    // Function to prevent backdrop clicks
    function preventBackdropClose(event) {
        // If clicking directly on the modal backdrop (not on modal-content or its children)
        if (event.target.classList.contains('modal') && !event.target.closest('.modal-content')) {
            event.preventDefault();
            event.stopPropagation();
            event.stopImmediatePropagation();
            return false;
        }
    }
    
    // Add event listeners to all modals when DOM is ready
    document.addEventListener('DOMContentLoaded', function() {
        // Add to existing modals
        document.querySelectorAll('.modal').forEach(function(modal) {
            modal.addEventListener('click', function(event) {
                // Only prevent if clicking directly on modal backdrop
                if (event.target === modal) {
                    event.preventDefault();
                    event.stopPropagation();
                    event.stopImmediatePropagation();
                    return false;
                }
            }, true); // Use capture phase
        });
        
        // Also prevent clicks on modal-content from bubbling
        document.querySelectorAll('.modal-content').forEach(function(content) {
            content.addEventListener('click', function(event) {
                event.stopPropagation();
            });
        });
    });
    
    // Also handle dynamically added modals (deferred - only when needed)
    // Removed MutationObserver to prevent performance issues
    // Modals will be handled when they're opened via their open functions
})();

// Prevent form resubmission on page refresh
if (window.history.replaceState) {
    window.history.replaceState(null, null, window.location.href);
}

// ============================================
// INTERACTIVE ENHANCEMENTS - Modern & Playful
// ============================================

// Animated Counter Function
function animateCounter(element, target, duration = 2000) {
    const start = 0;
    const increment = target / (duration / 16);
    let current = start;
    
    const timer = setInterval(() => {
        current += increment;
        if (current >= target) {
            element.textContent = Math.round(target);
            clearInterval(timer);
        } else {
            element.textContent = Math.round(current);
        }
    }, 16);
}

// Initialize animated counters on page load
document.addEventListener('DOMContentLoaded', function() {
    // Animate stat card numbers
    const statNumbers = document.querySelectorAll('.stat-content h3');
    statNumbers.forEach(function(stat) {
        const text = stat.textContent.trim();
        const number = parseInt(text.replace(/[^0-9]/g, ''));
        if (!isNaN(number) && number > 0) {
            stat.textContent = '0';
            setTimeout(() => {
                animateCounter(stat, number, 1500);
            }, 300);
        }
    });
    
    // Add interactive tooltips
    const tooltipElements = document.querySelectorAll('[data-tooltip]');
    tooltipElements.forEach(function(element) {
        element.addEventListener('mouseenter', function() {
            this.style.transition = 'all 0.3s';
        });
    });
    
    // Table row ripple effects DISABLED - removed as requested
    
    // Add CSS for ripple animation
    if (!document.getElementById('ripple-style')) {
        const style = document.createElement('style');
        style.id = 'ripple-style';
        style.textContent = `
            @keyframes ripple {
                to {
                    transform: scale(4);
                    opacity: 0;
                }
            }
        `;
        document.head.appendChild(style);
    }
    
    // Card tilt effect removed - using global mouse parallax instead
    
    // Enhanced button interactions
    const buttons = document.querySelectorAll('.btn');
    buttons.forEach(function(button) {
        button.addEventListener('click', function(e) {
            // Create ripple effect
            const ripple = document.createElement('span');
            const rect = this.getBoundingClientRect();
            const size = Math.max(rect.width, rect.height);
            const x = e.clientX - rect.left - size / 2;
            const y = e.clientY - rect.top - size / 2;
            
            ripple.style.cssText = `
                position: absolute;
                border-radius: 50%;
                background: rgba(255, 255, 255, 0.6);
                width: ${size}px;
                height: ${size}px;
                left: ${x}px;
                top: ${y}px;
                transform: scale(0);
                animation: buttonRipple 0.6s;
                pointer-events: none;
            `;
            
            this.style.position = 'relative';
            this.style.overflow = 'hidden';
            this.appendChild(ripple);
            
            setTimeout(() => ripple.remove(), 600);
        });
    });
    
    // Add button ripple animation
    if (!document.getElementById('button-ripple-style')) {
        const style = document.createElement('style');
        style.id = 'button-ripple-style';
        style.textContent = `
            @keyframes buttonRipple {
                to {
                    transform: scale(4);
                    opacity: 0;
                }
            }
        `;
        document.head.appendChild(style);
    }
    
    // Interactive form inputs with floating labels
    const formInputs = document.querySelectorAll('.form-group input, .form-group textarea, .form-group select');
    formInputs.forEach(function(input) {
        input.addEventListener('focus', function() {
            this.parentElement.classList.add('focused');
        });
        
        input.addEventListener('blur', function() {
            if (!this.value) {
                this.parentElement.classList.remove('focused');
            }
        });
        
        // Add shake animation on invalid
        input.addEventListener('invalid', function() {
            // Shake animation DISABLED
            // this.style.animation = 'shake 0.5s';
        });
    });
    
    // Add shake animation
    if (!document.getElementById('shake-style')) {
        const style = document.createElement('style');
        style.id = 'shake-style';
        style.textContent = `
            @keyframes shake {
                0%, 100% { transform: translateX(0); }
                25% { transform: translateX(-10px); }
                75% { transform: translateX(10px); }
            }
        `;
        document.head.appendChild(style);
    }
    
    // Smooth scroll for anchor links
    document.querySelectorAll('a[href^="#"]').forEach(function(anchor) {
        anchor.addEventListener('click', function(e) {
            const href = this.getAttribute('href');
            if (href !== '#' && href.length > 1) {
                const target = document.querySelector(href);
                if (target) {
                    e.preventDefault();
                    target.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start'
                    });
                }
            }
        });
    });
    
    // Interactive sidebar menu items
    const sidebarLinks = document.querySelectorAll('.sidebar-nav a');
    sidebarLinks.forEach(function(link) {
        link.addEventListener('click', function() {
            // Remove active class from all links
            sidebarLinks.forEach(l => l.parentElement.classList.remove('active'));
            // Add active class to clicked link
            this.parentElement.classList.add('active');
        });
    });
    
    // Add loading state to buttons on form submit
    const forms = document.querySelectorAll('form');
    forms.forEach(function(form) {
        form.addEventListener('submit', function() {
            const submitBtn = form.querySelector('button[type="submit"], input[type="submit"]');
            if (submitBtn && !submitBtn.disabled) {
                const originalText = submitBtn.textContent || submitBtn.value;
                submitBtn.disabled = true;
                submitBtn.innerHTML = '<span class="loading-spinner"></span> Processing...';
                
                // Re-enable after 10 seconds as fallback
                setTimeout(() => {
                    submitBtn.disabled = false;
                    submitBtn.textContent = originalText;
                }, 10000);
            }
        });
    });
    
    // Interactive modal enhancements
    const modals = document.querySelectorAll('.modal');
    modals.forEach(function(modal) {
        const closeBtn = modal.querySelector('.close');
        if (closeBtn) {
            closeBtn.addEventListener('click', function() {
                modal.style.animation = 'none';
                setTimeout(() => {
                    modal.style.display = 'none';
                }, 300);
            });
        }
    });
    
    // Add fadeOut animation
    if (!document.getElementById('fadeout-style')) {
        const style = document.createElement('style');
        style.id = 'fadeout-style';
        style.textContent = `
            @keyframes fadeOut {
                from { opacity: 1; }
                to { opacity: 0; }
            }
        `;
        document.head.appendChild(style);
    }
    
    // Interactive progress bars
    const progressBars = document.querySelectorAll('.progress-fill');
    progressBars.forEach(function(bar) {
        const width = bar.style.width || bar.getAttribute('data-width') || '0%';
        bar.style.width = '0%';
        setTimeout(() => {
            bar.style.transition = 'none';
            bar.style.width = width;
        }, 300);
    });
    
    // Mouse parallax effect DISABLED - removed as requested
    
    // Badge animations DISABLED - removed as requested
    
    // Typing effect disabled - keep titles static
    // Page titles now display immediately without animation
    // (Static styles are already applied by the code at the top of this file)
    
    // Interactive search with live results highlight (no transitions)
    const searchInputs = document.querySelectorAll('input[type="search"], input.search-input');
    searchInputs.forEach(function(input) {
        input.addEventListener('input', function() {
            const searchTerm = this.value.toLowerCase();
            if (searchTerm.length > 0) {
                // Highlight matching text in table rows
                const tableRows = document.querySelectorAll('.data-table tbody tr');
                tableRows.forEach(function(row) {
                    const text = row.textContent.toLowerCase();
                    if (text.includes(searchTerm)) {
                        row.style.backgroundColor = '#fff9e6';
                        row.style.transition = 'none';
                    } else {
                        row.style.backgroundColor = '';
                    }
                });
            } else {
                // Reset all rows
                const tableRows = document.querySelectorAll('.data-table tbody tr');
                tableRows.forEach(function(row) {
                    row.style.backgroundColor = '';
                });
            }
        });
    });
    
    // Add confetti effect on success actions (optional)
    window.showConfetti = function() {
        const colors = ['#1e3a8a', '#3b82f6', '#10b981', '#f59e0b', '#ef4444'];
        for (let i = 0; i < 50; i++) {
            setTimeout(() => {
                const confetti = document.createElement('div');
                confetti.style.cssText = `
                    position: fixed;
                    width: 10px;
                    height: 10px;
                    background: ${colors[Math.floor(Math.random() * colors.length)]};
                    left: ${Math.random() * 100}%;
                    top: -10px;
                    border-radius: 50%;
                    pointer-events: none;
                    z-index: 9999;
                    animation: confettiFall 3s linear;
                `;
                document.body.appendChild(confetti);
                setTimeout(() => confetti.remove(), 3000);
            }, i * 20);
        }
    };
    
    if (!document.getElementById('confetti-style')) {
        const style = document.createElement('style');
        style.id = 'confetti-style';
        style.textContent = `
            @keyframes confettiFall {
                to {
                    transform: translateY(100vh) rotate(360deg);
                    opacity: 0;
                }
            }
        `;
        document.head.appendChild(style);
    }
    
    // Add interactive hover sound effects (visual feedback only)
    const interactiveElements = document.querySelectorAll('.btn, .card, .stat-card, .sidebar-nav a');
    interactiveElements.forEach(function(element) {
        element.addEventListener('mouseenter', function() {
            this.style.transition = 'none';
        });
    });
    
    console.log('🎨 Interactive enhancements loaded!');
    
});