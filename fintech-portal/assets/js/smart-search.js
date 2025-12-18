// Smart Search & Filtering System
// Features: Live search, multi-select filters, saved presets, autocomplete, filter chips

class SmartSearch {
    constructor(options) {
        this.container = options.container || document;
        this.searchInput = options.searchInput;
        this.table = options.table;
        this.filters = options.filters || {};
        this.presetKey = options.presetKey || 'smartSearchPresets';
        this.debounceDelay = options.debounceDelay || 300;
        
        this.activeFilters = {};
        this.searchTerm = '';
        this.suggestions = [];
        this.searchTimeout = null;
        
        this.init();
    }
    
    init() {
        console.log('SmartSearch: init() called', {
            hasSearchInput: !!this.searchInput,
            hasTable: !!this.table,
            searchInputType: typeof this.searchInput,
            tableId: this.table?.id || this.table?.className || 'no-id'
        });
        
        if (!this.searchInput) {
            console.error('SmartSearch: No search input provided!');
            return;
        }
        
        if (!this.table) {
            console.error('SmartSearch: No table provided!');
            return;
        }
        
        // Get the actual DOM element if it's a selector string
        const actualSearchInput = typeof this.searchInput === 'string' 
            ? this.container.querySelector(this.searchInput) 
            : this.searchInput;
            
        const actualTable = typeof this.table === 'string'
            ? this.container.querySelector(this.table)
            : this.table;
        
        if (!actualSearchInput) {
            console.error('SmartSearch: Search input element not found!', this.searchInput);
            return;
        }
        
        if (!actualTable) {
            console.error('SmartSearch: Table element not found!', this.table);
            return;
        }
        
        // Update references to actual DOM elements
        this.searchInput = actualSearchInput;
        this.table = actualTable;
        
        console.log('SmartSearch: Setting up features...', {
            searchInputName: this.searchInput.name || this.searchInput.id,
            tableRows: this.table.querySelectorAll('tbody tr').length
        });
        
        // Reduced interactivity - only basic live search, no autocomplete/chips/presets
        this.setupLiveSearch();
        this.setupMultiSelectFilters();
        // Removed: setupAutocomplete(), setupFilterChips(), setupPresets()
        
        // Initial filter application
        setTimeout(() => {
            console.log('SmartSearch: Applying initial filters...');
            this.applyFilters();
            // Removed: updateFilterChips() - too interactive
        }, 100);
    }
    
    // Live Search - Results update as you type
    setupLiveSearch() {
        const input = typeof this.searchInput === 'string' 
            ? this.container.querySelector(this.searchInput) 
            : this.searchInput;
        
        if (!input) {
            console.warn('Search input not found for live search');
            return;
        }
        
        console.log('Setting up live search for:', input);
        
        // Store original value
        const originalValue = input.value || '';
        if (originalValue) {
            this.searchTerm = originalValue.toLowerCase().trim();
        }
        
        input.addEventListener('input', (e) => {
            clearTimeout(this.searchTimeout);
            const newSearchTerm = e.target.value.toLowerCase().trim();
            this.searchTerm = newSearchTerm;
            
            console.log('SmartSearch: Input event triggered. New search term:', this.searchTerm);
            
            // Debounce search
            this.searchTimeout = setTimeout(() => {
                console.log('SmartSearch: Applying search filter after debounce:', this.searchTerm);
                this.applyFilters();
                this.updateSearchHighlight();
                this.updateFilterChips();
            }, this.debounceDelay);
        });
        
        // Clear search on escape
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                input.value = '';
                this.searchTerm = '';
                this.applyFilters();
                this.updateFilterChips();
            }
        });
        
        // Prevent form submission on Enter (for live search)
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                e.stopPropagation();
                this.applyFilters();
                return false;
            }
        });
        
        // Prevent form submission when typing - disable form submission entirely for live search
        const form = input.closest('form');
        if (form) {
            form.addEventListener('submit', (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.applyFilters();
                return false;
            });
        }
    }
    
    // Search Suggestions - Autocomplete as you type
    setupAutocomplete() {
        const input = typeof this.searchInput === 'string' 
            ? this.container.querySelector(this.searchInput) 
            : this.searchInput;
        
        if (!input) {
            console.warn('Search input not found for autocomplete');
            return;
        }
        
        // Check if suggestions container already exists
        const inputWrapper = input.parentElement;
        if (!inputWrapper) return;
        
        // Make sure parent has relative positioning
        if (getComputedStyle(inputWrapper).position === 'static') {
            inputWrapper.style.position = 'relative';
        }
        
        let suggestionsContainer = inputWrapper.querySelector('.search-suggestions');
        if (!suggestionsContainer) {
            suggestionsContainer = document.createElement('div');
            suggestionsContainer.className = 'search-suggestions';
            suggestionsContainer.style.cssText = `
                position: absolute;
                top: 100%;
                left: 0;
                right: 0;
                background: white;
                border: 1px solid #e5e7eb;
                border-radius: 8px;
                box-shadow: 0 4px 12px rgba(0,0,0,0.1);
                max-height: 300px;
                overflow-y: auto;
                z-index: 1000;
                display: none;
                margin-top: 4px;
            `;
            
            inputWrapper.appendChild(suggestionsContainer);
        }
        
        input.addEventListener('input', (e) => {
            const term = e.target.value.toLowerCase().trim();
            
            if (term.length < 2) {
                suggestionsContainer.style.display = 'none';
                return;
            }
            
            this.generateSuggestions(term, suggestionsContainer);
        });
        
        // Hide suggestions when clicking outside
        document.addEventListener('click', (e) => {
            if (!inputWrapper.contains(e.target)) {
                suggestionsContainer.style.display = 'none';
            }
        });
        
        // Hide on escape
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                suggestionsContainer.style.display = 'none';
            }
        });
    }
    
    generateSuggestions(term, container) {
        if (!this.table) {
            container.style.display = 'none';
            return;
        }
        
        const rows = this.table.querySelectorAll('tbody tr:not([style*="display: none"])');
        const exactMatches = [];
        const partialMatches = [];
        
        rows.forEach(row => {
            const cells = row.querySelectorAll('td');
            cells.forEach(cell => {
                const text = cell.textContent.trim();
                const lowerText = text.toLowerCase();
                
                if (lowerText.includes(term)) {
                    // Extract potential suggestions from cell text
                    const words = text.split(/\s+/);
                    words.forEach(word => {
                        const lowerWord = word.toLowerCase();
                        // Exact start match
                        if (lowerWord.startsWith(term) && word.length > term.length && word.length <= 30) {
                            exactMatches.push(word);
                        }
                        // Partial match
                        else if (lowerWord.includes(term) && word.length > term.length && word.length <= 30) {
                            partialMatches.push(word);
                        }
                    });
                    
                    // Also add full cell text if it's a good match
                    if (text.length > term.length && text.length <= 50) {
                        if (lowerText.startsWith(term)) {
                            exactMatches.push(text);
                        } else {
                            partialMatches.push(text);
                        }
                    }
                }
            });
        });
        
        // Combine and deduplicate
        const allSuggestions = [...new Set([...exactMatches, ...partialMatches])].slice(0, 8);
        
        if (allSuggestions.length === 0) {
            container.style.display = 'none';
            return;
        }
        
        container.innerHTML = '';
        allSuggestions.forEach(suggestion => {
            const item = document.createElement('div');
            item.className = 'suggestion-item';
            item.style.cssText = `
                padding: 10px 15px;
                cursor: pointer;
                border-bottom: 1px solid #f3f4f6;
                transition: background 0.2s;
                display: flex;
                align-items: center;
                gap: 8px;
            `;
            
            // Highlight matching part
            const lowerSuggestion = suggestion.toLowerCase();
            const index = lowerSuggestion.indexOf(term);
            let highlighted = suggestion;
            if (index >= 0) {
                const before = suggestion.substring(0, index);
                const match = suggestion.substring(index, index + term.length);
                const after = suggestion.substring(index + term.length);
                highlighted = `${before}<mark style="background: #fef08a; padding: 2px 0; font-weight: 600;">${match}</mark>${after}`;
            }
            
            item.innerHTML = `
                <i class="fas fa-search" style="color: #6b7280; font-size: 12px;"></i>
                <span>${highlighted}</span>
            `;
            
            item.addEventListener('mouseenter', () => {
                item.style.background = '#f3f4f6';
            });
            item.addEventListener('mouseleave', () => {
                item.style.background = 'white';
            });
            item.addEventListener('click', () => {
                const input = typeof this.searchInput === 'string' 
                    ? this.container.querySelector(this.searchInput) 
                    : this.searchInput;
                if (input) {
                    input.value = suggestion;
                    this.searchTerm = suggestion.toLowerCase();
                    this.applyFilters();
                    this.updateFilterChips();
                    container.style.display = 'none';
                }
            });
            container.appendChild(item);
        });
        
        container.style.display = 'block';
    }
    
    // Multi-select Filters and Single-select Filters
    setupMultiSelectFilters() {
        // Handle multi-select filters (with data-multi-filter attribute)
        const multiSelectFilters = this.container.querySelectorAll('select[data-multi-filter]');
        
        multiSelectFilters.forEach(select => {
            // Check if already converted
            if (select.hasAttribute('data-smart-search-converted')) {
                return;
            }
            
            // Mark as converted
            select.setAttribute('data-smart-search-converted', 'true');
            
            // Convert to multi-select
            select.setAttribute('multiple', 'multiple');
            select.style.minHeight = '100px';
            select.style.padding = '8px';
            
            // Preserve existing selections
            const currentValue = select.value;
            if (currentValue) {
                const option = select.querySelector(`option[value="${currentValue}"]`);
                if (option) {
                    option.selected = true;
                }
            }
            
            // Initialize active filters from current selection
            const selected = Array.from(select.selectedOptions).map(opt => opt.value);
            this.activeFilters[select.name] = selected.filter(v => v);
            
            // Add visual indicator wrapper
            const wrapper = document.createElement('div');
            wrapper.className = 'multi-select-wrapper';
            wrapper.style.position = 'relative';
            select.parentElement.insertBefore(wrapper, select);
            wrapper.appendChild(select);
            
            // Prevent form submission on filter change
            const form = select.closest('form');
            if (form) {
                form.addEventListener('submit', (e) => {
                    e.preventDefault();
                    return false;
                });
            }
            
            // Add change listener
            select.addEventListener('change', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const selected = Array.from(select.selectedOptions).map(opt => opt.value);
                this.activeFilters[select.name] = selected.filter(v => v);
                console.log('Multi-select filter changed:', select.name, this.activeFilters[select.name]);
                this.applyFilters();
                this.updateFilterChips();
                return false;
            });
        });
        
        // Handle single-select filters (status filters, etc.) - exclude search inputs and date inputs
        const singleSelectFilters = this.container.querySelectorAll('select:not([data-multi-filter]):not([name*="date"]):not([name*="search"])');
        
        singleSelectFilters.forEach(select => {
            // Skip if already handled
            if (select.hasAttribute('data-smart-search-converted')) {
                return;
            }
            
            // Mark as converted
            select.setAttribute('data-smart-search-converted', 'true');
            
            // Initialize active filter from current selection
            const currentValue = select.value;
            if (currentValue) {
                this.activeFilters[select.name] = [currentValue];
            } else {
                this.activeFilters[select.name] = [];
            }
            
            // Prevent form submission on filter change
            const form = select.closest('form');
            if (form) {
                form.addEventListener('submit', (e) => {
                    e.preventDefault();
                    return false;
                });
            }
            
            // Add change listener for live filtering
            select.addEventListener('change', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const value = select.value;
                if (value) {
                    this.activeFilters[select.name] = [value];
                } else {
                    this.activeFilters[select.name] = [];
                }
                console.log('Single-select filter changed:', select.name, this.activeFilters[select.name]);
                this.applyFilters();
                this.updateFilterChips();
                return false;
            });
        });
    }
    
    // Filter Chips - Visual tags showing active filters
    setupFilterChips() {
        // Check if chips container already exists
        let chipsContainer = this.container.querySelector('.filter-chips-container');
        if (!chipsContainer) {
            chipsContainer = document.createElement('div');
            chipsContainer.className = 'filter-chips-container';
            chipsContainer.style.cssText = `
                display: none;
                flex-wrap: wrap;
                gap: 8px;
                margin: 15px 0;
                padding: 12px;
                background: linear-gradient(135deg, #f0f4ff, #e0e7ff);
                border: 1px solid #c7d2fe;
                border-radius: 8px;
                min-height: 40px;
                animation: slideDown 0.3s ease;
            `;
            
            const searchContainer = this.searchInput 
                ? (typeof this.searchInput === 'string' 
                    ? this.container.querySelector(this.searchInput) 
                    : this.searchInput).closest('.card-body, .form-group, form, #usersFilterForm, div[id*="Filter"]')
                : this.container.querySelector('.card-body');
            
            if (searchContainer && !searchContainer.querySelector('.filter-chips-container')) {
                // Try to insert before the table, otherwise append
                const table = this.table;
                if (table && table.parentElement) {
                    table.parentElement.insertBefore(chipsContainer, table);
                } else {
                    searchContainer.appendChild(chipsContainer);
                }
            }
        }
        
        this.chipsContainer = chipsContainer;
    }
    
    updateFilterChips() {
        if (!this.chipsContainer) return;
        
        this.chipsContainer.innerHTML = '';
        
        // Add search term chip
        if (this.searchTerm) {
            const chip = this.createFilterChip('Search', this.searchTerm, () => {
                const input = typeof this.searchInput === 'string' 
                    ? this.container.querySelector(this.searchInput) 
                    : this.searchInput;
                if (input) {
                    input.value = '';
                    this.searchTerm = '';
                    this.applyFilters();
                }
            });
            this.chipsContainer.appendChild(chip);
        }
        
        // Add filter chips
        Object.keys(this.activeFilters).forEach(filterName => {
            const values = this.activeFilters[filterName];
            if (values && values.length > 0) {
                values.forEach(value => {
                    const filterLabel = this.getFilterLabel(filterName, value);
                    const chip = this.createFilterChip(filterLabel, value, () => {
                        const select = this.container.querySelector(`select[name="${filterName}"]`);
                        if (select) {
                            const option = select.querySelector(`option[value="${value}"]`);
                            if (option) {
                                option.selected = false;
                                select.dispatchEvent(new Event('change'));
                            }
                        }
                    });
                    this.chipsContainer.appendChild(chip);
                });
            }
        });
        
        // Show/hide container with animation
        const hasActiveFilters = this.searchTerm || Object.keys(this.activeFilters).some(k => this.activeFilters[k]?.length > 0);
        if (hasActiveFilters) {
            this.chipsContainer.style.display = 'flex';
            this.chipsContainer.style.animation = 'none';
        } else {
            this.chipsContainer.style.display = 'none';
        }
    }
    
    createFilterChip(label, value, onRemove) {
        const chip = document.createElement('div');
        chip.className = 'filter-chip';
        chip.style.cssText = `
            display: inline-flex;
            align-items: center;
            gap: 6px;
            padding: 6px 12px;
            background: linear-gradient(135deg, #3b82f6, #2563eb);
            color: white;
            border-radius: 20px;
            font-size: 12px;
            font-weight: 500;
            animation: fadeIn 0.3s;
        `;
        
        chip.innerHTML = `
            <span>${label}: <strong>${value}</strong></span>
            <button type="button" style="
                background: rgba(255,255,255,0.3);
                border: none;
                border-radius: 50%;
                width: 18px;
                height: 18px;
                color: white;
                cursor: pointer;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 12px;
                transition: background 0.2s;
            " onmouseover="this.style.background='rgba(255,255,255,0.5)'" onmouseout="this.style.background='rgba(255,255,255,0.3)'">
                ×
            </button>
        `;
        
        chip.querySelector('button').addEventListener('click', onRemove);
        
        return chip;
    }
    
    getFilterLabel(filterName, value) {
        const labels = {
            'role_filter': 'Role',
            'status_filter': 'Status',
            'api_status_filter': 'Status',
            'partner_status_filter': 'Status',
            'company_active_filter': 'Active',
            'api_active_filter': 'Active'
        };
        return labels[filterName] || filterName.replace('_filter', '').replace('_', ' ');
    }
    
    // Saved Filter Presets
    setupPresets() {
        // Check if presets container already exists
        let presetContainer = this.container.querySelector('.filter-presets');
        if (!presetContainer) {
            presetContainer = document.createElement('div');
            presetContainer.className = 'filter-presets';
            presetContainer.style.cssText = `
                display: flex;
                gap: 8px;
                margin-bottom: 15px;
                flex-wrap: wrap;
            `;
            
            const searchContainer = this.searchInput 
                ? (typeof this.searchInput === 'string' 
                    ? this.container.querySelector(this.searchInput) 
                    : this.searchInput).closest('.card-body, form, #usersFilterForm, div[id*="Filter"]')
                : this.container.querySelector('.card-body');
            
            if (searchContainer && !searchContainer.querySelector('.filter-presets')) {
                searchContainer.insertBefore(presetContainer, searchContainer.firstChild);
            } else if (!searchContainer) {
                return; // No container found
            }
        } else {
            // Clear existing content if re-initializing
            presetContainer.innerHTML = '';
        }
        
        // Load saved presets
        const presets = this.loadPresets();
        
        // Add save current button
        const saveBtn = document.createElement('button');
        saveBtn.type = 'button';
        saveBtn.className = 'btn btn-sm btn-outline-primary';
        saveBtn.innerHTML = '<i class="fas fa-save"></i> Save Current Filters';
        saveBtn.style.cssText = 'font-size: 12px; padding: 6px 12px;';
        saveBtn.addEventListener('click', () => this.saveCurrentPreset());
        presetContainer.appendChild(saveBtn);
        
        // Add preset buttons
        presets.forEach((preset, index) => {
            const presetBtn = document.createElement('button');
            presetBtn.type = 'button';
            presetBtn.className = 'btn btn-sm btn-outline-secondary';
            presetBtn.textContent = preset.name;
            presetBtn.style.cssText = 'font-size: 12px; padding: 6px 12px; position: relative;';
            presetBtn.innerHTML = `
                ${preset.name}
                <button type="button" class="preset-delete" style="
                    position: absolute;
                    top: -6px;
                    right: -6px;
                    background: #ef4444;
                    color: white;
                    border: none;
                    border-radius: 50%;
                    width: 18px;
                    height: 18px;
                    font-size: 10px;
                    cursor: pointer;
                ">×</button>
            `;
            
            presetBtn.addEventListener('click', (e) => {
                if (e.target.classList.contains('preset-delete')) {
                    this.deletePreset(index);
                    presetBtn.remove();
                } else {
                    this.loadPreset(preset);
                }
            });
            
            presetContainer.appendChild(presetBtn);
        });
    }
    
    saveCurrentPreset() {
        const name = prompt('Enter a name for this filter preset:');
        if (!name) return;
        
        const preset = {
            name: name,
            searchTerm: this.searchTerm,
            filters: { ...this.activeFilters }
        };
        
        const presets = this.loadPresets();
        presets.push(preset);
        localStorage.setItem(this.presetKey, JSON.stringify(presets));
        
        // Reload presets UI
        location.reload();
    }
    
    loadPreset(preset) {
        this.searchTerm = preset.searchTerm || '';
        this.activeFilters = { ...preset.filters };
        
        // Update search input
        const input = typeof this.searchInput === 'string' 
            ? this.container.querySelector(this.searchInput) 
            : this.searchInput;
        if (input) {
            input.value = this.searchTerm;
        }
        
        // Update filter selects
        Object.keys(this.activeFilters).forEach(filterName => {
            const select = this.container.querySelector(`select[name="${filterName}"]`);
            if (select) {
                Array.from(select.options).forEach(option => {
                    option.selected = this.activeFilters[filterName].includes(option.value);
                });
            }
        });
        
        this.applyFilters();
        this.updateFilterChips();
    }
    
    loadPresets() {
        try {
            const stored = localStorage.getItem(this.presetKey);
            return stored ? JSON.parse(stored) : [];
        } catch {
            return [];
        }
    }
    
    deletePreset(index) {
        const presets = this.loadPresets();
        presets.splice(index, 1);
        localStorage.setItem(this.presetKey, JSON.stringify(presets));
    }
    
    // Apply filters to table
    applyFilters() {
        if (!this.table) {
            console.warn('SmartSearch: Table not found for filtering');
            return;
        }
        
        const rows = this.table.querySelectorAll('tbody tr');
        if (rows.length === 0) {
            console.warn('SmartSearch: No table rows found in tbody');
            return;
        }
        
        console.log(`SmartSearch: Applying filters to ${rows.length} rows. Search term: "${this.searchTerm}", Active filters:`, this.activeFilters);
        
        let visibleCount = 0;
        
        rows.forEach((row, index) => {
            let visible = true;
            
            // Apply search filter
            if (this.searchTerm) {
                const text = row.textContent.toLowerCase();
                const matches = text.includes(this.searchTerm);
                if (!matches) {
                    visible = false;
                }
                if (index === 0) {
                    console.log(`SmartSearch: First row text: "${text.substring(0, 100)}...", Search term: "${this.searchTerm}", Matches: ${matches}`);
                }
            }
            
            // Apply active filters
            Object.keys(this.activeFilters).forEach(filterName => {
                const values = this.activeFilters[filterName];
                if (values && values.length > 0) {
                    // Find the cell that matches this filter
                    const headerIndex = this.getHeaderIndex(filterName);
                    if (headerIndex >= 0) {
                        const cells = row.querySelectorAll('td');
                        if (cells[headerIndex]) {
                            const cell = cells[headerIndex];
                            const cellText = cell.textContent.toLowerCase().trim();
                            // Check if any of the selected values match
                            const matches = values.some(v => {
                                const val = v.toLowerCase().trim();
                                return cellText.includes(val) || 
                                       cellText === val ||
                                       cellText.includes(val.replace('_', ' '));
                            });
                            if (!matches) {
                                visible = false;
                            }
                        }
                    }
                }
            });
            
            // Show/hide row
            row.style.display = visible ? '' : 'none';
            if (visible) visibleCount++;
        });
        
        console.log(`SmartSearch: Filtering complete. ${visibleCount} of ${rows.length} rows visible`);
        
        // Update results count
        this.updateResultsCount(visibleCount, rows.length);
    }
    
    getHeaderIndex(filterName) {
        const headers = this.table.querySelectorAll('thead th');
        const filterMap = {
            'role_filter': ['role'],
            'status_filter': ['status'],
            'api_status_filter': ['status'],
            'partner_status_filter': ['status'],
            'company_active_filter': ['active'],
            'api_active_filter': ['active']
        };
        
        const searchTerms = filterMap[filterName] || [filterName.replace('_filter', '')];
        
        for (let i = 0; i < headers.length; i++) {
            const headerText = headers[i].textContent.toLowerCase();
            if (searchTerms.some(term => headerText.includes(term))) {
                return i;
            }
        }
        return -1;
    }
    
    updateSearchHighlight() {
        if (!this.searchTerm || !this.table) return;
        
        const rows = this.table.querySelectorAll('tbody tr');
        rows.forEach(row => {
            const cells = row.querySelectorAll('td');
            cells.forEach(cell => {
                const text = cell.textContent;
                if (text.toLowerCase().includes(this.searchTerm)) {
                    const regex = new RegExp(`(${this.searchTerm})`, 'gi');
                    cell.innerHTML = text.replace(regex, '<mark style="background: #fef08a; padding: 2px 4px; border-radius: 3px;">$1</mark>');
                }
            });
        });
    }
    
    updateResultsCount(visible, total) {
        let countElement = this.container.querySelector('.results-count');
        if (!countElement) {
            countElement = document.createElement('div');
            countElement.className = 'results-count';
            countElement.style.cssText = `
                padding: 10px 15px;
                background: #f0f4ff;
                border-radius: 8px;
                margin-bottom: 15px;
                font-size: 14px;
                color: #3b82f6;
                font-weight: 500;
            `;
            const tableContainer = this.table?.parentElement;
            if (tableContainer) {
                tableContainer.insertBefore(countElement, this.table);
            }
        }
        
        countElement.innerHTML = `
            <i class="fas fa-filter"></i> 
            Showing <strong>${visible}</strong> of <strong>${total}</strong> results
        `;
    }
}

// Auto-initialize on pages with tables - Universal approach
(function() {
    const initializedTables = new Set();
    
    function initSmartSearch() {
        console.log('Initializing Smart Search for all tables...');
        
        // Find all tables on the page
        const allTables = document.querySelectorAll('.data-table, table.data-table');
        
        allTables.forEach((table, index) => {
            // Skip if already initialized
            if (table.hasAttribute('data-smart-search-initialized')) {
                return;
            }
            
            // Try to find a search input near this table
            let searchInput = null;
            let container = null;
            
            // Strategy 1: Look for search input in the same content section (check even if hidden)
            const contentSection = table.closest('.content-section, .tab-content, [class*="tab"], [id*="tab"]');
            if (contentSection) {
                // Look in all cards/forms within this content section (even if section is hidden)
                // Use querySelectorAll to find all, then pick the first one
                const searchInputs = contentSection.querySelectorAll('input.search-input, input[name*="search"], input[type="text"][class*="search"], input[placeholder*="Search" i], input[placeholder*="search"]');
                if (searchInputs.length > 0) {
                    searchInput = searchInputs[0]; // Take the first one found
                    container = contentSection;
                    console.log(`SmartSearch: Found search input in content section for table ${index + 1}`, {
                        sectionId: contentSection.id || contentSection.className,
                        searchInputName: searchInput.name || searchInput.id
                    });
                }
            }
            
            // Strategy 2: Look for search input in sibling cards before the table (within same section)
            if (!searchInput && contentSection) {
                const tableCard = table.closest('.card');
                if (tableCard && tableCard.parentElement) {
                    // Look through previous siblings within the same content section
                    let sibling = tableCard.previousElementSibling;
                    let checked = 0;
                    while (sibling && checked < 10) { // Check up to 10 previous siblings
                        // Make sure sibling is still within the same content section
                        if (!contentSection.contains(sibling)) {
                            break;
                        }
                        
                        const form = sibling.querySelector('form');
                        if (form) {
                            const formInput = form.querySelector('input.search-input, input[name*="search"], input[placeholder*="Search" i], input[placeholder*="search"]');
                            if (formInput) {
                                searchInput = formInput;
                                container = form.closest('.card, .content-section') || form;
                                console.log(`SmartSearch: Found search input in previous sibling card for table ${index + 1}`);
                                break;
                            }
                        }
                        // Also check directly in the sibling card
                        const directInput = sibling.querySelector('input.search-input, input[name*="search"], input[placeholder*="Search" i], input[placeholder*="search"]');
                        if (directInput) {
                            searchInput = directInput;
                            container = sibling;
                            console.log(`SmartSearch: Found search input directly in sibling for table ${index + 1}`);
                            break;
                        }
                        sibling = sibling.previousElementSibling;
                        checked++;
                    }
                }
            }
            
            // Strategy 3: Look for search input in the same card/section/form
            if (!searchInput) {
                const card = table.closest('.card, .dashboard-content, form, .filter-card, .search-card');
                if (card) {
                    searchInput = card.querySelector('input.search-input, input[name*="search"], input[type="text"][class*="search"], input[placeholder*="Search" i], input[placeholder*="search"]');
                    if (searchInput) {
                        container = card;
                        console.log(`SmartSearch: Found search input in card/form for table ${index + 1}`);
                    }
                }
            }
            
            // Strategy 3b: Look for search input in parent form
            if (!searchInput) {
                const form = table.closest('form');
                if (form) {
                    searchInput = form.querySelector('input.search-input, input[name*="search"], input[type="text"][class*="search"], input[placeholder*="Search" i], input[placeholder*="search"]');
                    if (searchInput) {
                        container = form;
                        console.log(`SmartSearch: Found search input in parent form for table ${index + 1}`);
                    }
                }
            }
            
            // Strategy 4: Look for search input by matching table index with search input index
            // This works when there are multiple tables and multiple search inputs in the same order
            if (!searchInput) {
                const allSearchInputs = Array.from(document.querySelectorAll('input.search-input, input[name*="search"], input[type="text"][class*="search"], input[placeholder*="Search" i], input[placeholder*="search"]'));
                if (allSearchInputs.length > 0 && index < allSearchInputs.length) {
                    searchInput = allSearchInputs[index];
                    container = searchInput.closest('.card, form, .content-section, .tab-content') || document;
                    console.log(`SmartSearch: Matched table ${index + 1} with search input ${index + 1} by index`);
                }
            }
            
            // Strategy 5: Look for search input anywhere on the page (for single table pages)
            if (!searchInput && allTables.length === 1) {
                searchInput = document.querySelector('input.search-input, input[name*="search"], input[type="text"][class*="search"], input[placeholder*="Search" i], input[placeholder*="search"]');
                container = searchInput ? (searchInput.closest('.card, form, .content-section, .tab-content') || document) : document;
            }
            
            // Strategy 6: Look for any text input with "search" in name/class/id (more flexible)
            if (!searchInput) {
                const allTextInputs = Array.from(document.querySelectorAll('input[type="text"]'));
                searchInput = allTextInputs.find(input => {
                    const name = (input.name || '').toLowerCase();
                    const className = (input.className || '').toLowerCase();
                    const id = (input.id || '').toLowerCase();
                    return name.includes('search') || className.includes('search') || id.includes('search');
                });
                if (searchInput) {
                    container = searchInput.closest('.card, form, .content-section, .tab-content, .filter-card') || document;
                    console.log(`SmartSearch: Found search input by flexible matching for table ${index + 1}`);
                }
            }
            
            // If we found both table and search input, initialize
            if (searchInput && table) {
                // Generate unique preset key based on table context
                const pageName = window.location.pathname.split('/').pop().replace('.php', '') || 'page';
                const presetKey = `${pageName}SearchPresets${index}`;
                
                console.log(`SmartSearch: Initializing for table ${index + 1}:`, {
                    table: table,
                    searchInput: searchInput,
                    searchInputName: searchInput.name || searchInput.id || 'no-name',
                    container: container,
                    presetKey: presetKey,
                    tableRows: table.querySelectorAll('tbody tr').length
                });
                
                try {
                    const smartSearch = new SmartSearch({
                        container: container || document,
                        searchInput: searchInput,
                        table: table,
                        presetKey: presetKey
                    });
                    table.setAttribute('data-smart-search-initialized', 'true');
                    initializedTables.add(table);
                    console.log(`SmartSearch: Successfully initialized for table ${index + 1}!`, smartSearch);
                } catch (error) {
                    console.error(`SmartSearch: Error initializing for table ${index + 1}:`, error);
                    console.error(error.stack);
                }
            } else {
                // Debug: Find all search inputs on the page
                const allSearchInputs = document.querySelectorAll('input.search-input, input[name*="search"], input[type="text"][class*="search"], input[placeholder*="Search" i], input[placeholder*="search"]');
                console.warn(`SmartSearch: Skipping table ${index + 1}:`, {
                    hasTable: !!table,
                    hasSearchInput: !!searchInput,
                    tableId: table?.id || 'no-id',
                    tableClass: table?.className || 'no-class',
                    tableParent: table?.parentElement?.className || 'no-parent',
                    totalSearchInputsOnPage: allSearchInputs.length,
                    searchInputNames: Array.from(allSearchInputs).map(inp => inp.name || inp.id || 'no-name'),
                    tableLocation: {
                        closestCard: table.closest('.card')?.className || 'no-card',
                        closestSection: table.closest('.content-section')?.id || 'no-section',
                        parentCard: table.parentElement?.closest('.card')?.className || 'no-parent-card'
                    }
                });
            }
        });
        
        // Also initialize for any search inputs that might not be near tables (for future use)
        const standaloneSearchInputs = document.querySelectorAll('input.search-input:not([data-smart-search-initialized])');
        standaloneSearchInputs.forEach((input, index) => {
            // Check if this input is already associated with a table
            const associatedTable = input.closest('.card, form')?.querySelector('.data-table');
            if (!associatedTable) {
                // This is a standalone search - we could add table-less search functionality here
                input.setAttribute('data-smart-search-initialized', 'true');
            }
        });
    }
    
    // Initialize when DOM is ready
    function runInit() {
        setTimeout(initSmartSearch, 100);
    }
    
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', runInit);
    } else {
        runInit();
    }
    
    // Also run after a short delay to catch dynamically loaded content
    setTimeout(runInit, 500);
})();

