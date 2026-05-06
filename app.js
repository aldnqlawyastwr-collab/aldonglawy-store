// ============================================
// Al-Dongolawi Store - Fixed No-Hang Version
// ============================================

var CONFIG = {
    SUPABASE_URL: 'https://sxsdzcwpvyimzpljicnr.supabase.co',
    SUPABASE_ANON_KEY: 'sb_publishable_xUbpZK18wP49GA2gIIeD9Q_Pt3I5Xce',
    STORAGE_BUCKET: 'product-images',
    WHATSAPP_NUMBER: '249922438031',
    CURRENCY: 'جنيه'
};

var supabaseClient = null;

try {
    if (typeof window.supabase !== 'undefined') {
        supabaseClient = window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
        console.log('✅ Supabase ready');
    } else {
        console.error('❌ Supabase not loaded');
    }
} catch (e) {
    console.error('❌ Supabase error:', e.message);
}

var WHATSAPP_TEMPLATES = {
    inquiry: function(name, price) {
        return encodeURIComponent('🌟 *السلام عليكم* 🌟\n\nأريد الاستفسار عن:\n📱 *' + name + '*\n💰 السعر: ' + price + '\n\nهل هو متوفر؟');
    },
    order: function(name, price) {
        return encodeURIComponent('🛒 *طلب جديد* 🛒\n\nالمنتج: 📱 *' + name + '*\nالسعر: 💰 ' + price + '\n\nأرغب في شراء هذا المنتج.');
    }
};

var isAdminPage = window.location.pathname.indexOf('admin.html') > -1;
var currentLang = 'ar';
var allProducts = [];
var filteredProducts = [];
var currentSort = 'newest';
var adminSession = null;

document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 Starting...');
    if (isAdminPage) {
        initAdminPage();
    } else {
        initHomePage();
    }
});

// ============================================
// HOME PAGE
// ============================================
function initHomePage() {
    if (document.getElementById('menuToggle')) initNavigation();
    initScrollSpy();
    initLanguageToggle();
    initSearch();
    initSortButtons();
    initModal();
    loadProducts();
}

async function loadProducts() {
    var grid = document.getElementById('productsGrid');
    var spinner = document.getElementById('loadingSpinner');
    var noProducts = document.getElementById('noProducts');
    if (!supabaseClient || !grid) return;

    try {
        if (spinner) spinner.style.display = 'block';
        var result = await supabaseClient.from('products').select('*').order('created_at', { ascending: false });
        if (result.error) throw result.error;
        allProducts = result.data || [];
        filteredProducts = allProducts.slice();
        if (spinner) spinner.style.display = 'none';
        if (allProducts.length === 0) {
            if (noProducts) noProducts.style.display = 'block';
            return;
        }
        if (noProducts) noProducts.style.display = 'none';
        renderProducts(filteredProducts);
    } catch (error) {
        console.error('❌ Load error:', error);
        if (spinner) spinner.style.display = 'none';
    }
}

function renderProducts(products) {
    var grid = document.getElementById('productsGrid');
    if (!grid) return;
    grid.querySelectorAll('.product-card').forEach(function(c) { c.remove(); });
    if (products.length === 0) {
        var div = document.createElement('div');
        div.style.cssText = 'grid-column:1/-1;text-align:center;padding:3rem;';
        div.innerHTML = '<p>🔍 لا توجد نتائج</p>';
        grid.appendChild(div);
        return;
    }
    products.forEach(function(p) { grid.appendChild(createProductCard(p)); });
}

function createProductCard(product) {
    var card = document.createElement('div');
    card.className = 'product-card';
    var imgDiv = document.createElement('div');
    imgDiv.className = 'product-image';
    if (product.image_url) {
        var img = document.createElement('img');
        img.src = product.image_url;
        img.onerror = function() { imgDiv.innerHTML = '📱'; imgDiv.style.fontSize = '5rem'; };
        imgDiv.appendChild(img);
    } else {
        imgDiv.innerHTML = '📱';
        imgDiv.style.fontSize = '5rem';
    }

    var qv = document.createElement('button');
    qv.className = 'quick-view-btn';
    qv.textContent = '👁️ نظرة سريعة';
    qv.onclick = function(e) { e.stopPropagation(); openQuickView(product); };
    imgDiv.appendChild(qv);

    var info = document.createElement('div');
    info.className = 'product-info';
    var price = parseFloat(product.price);
    var priceText = !isNaN(price) ? price.toLocaleString('ar-SD') + ' ' + CONFIG.CURRENCY : '---';

    info.innerHTML = '<h3 class="product-name">' + (product.name || '') + '</h3>' +
        '<p class="product-description">' + (product.description || '') + '</p>' +
        '<div class="product-price">' + priceText + '</div>' +
        '<div class="product-buttons">' +
        '<button class="order-btn">💬 اطلب الآن</button>' +
        '<button class="inquiry-btn">❓ استفسار</button>' +
        '</div>';

    info.querySelector('.order-btn').onclick = function(e) {
        e.stopPropagation();
        window.open('https://wa.me/' + CONFIG.WHATSAPP_NUMBER + '?text=' + WHATSAPP_TEMPLATES.order(product.name, priceText), '_blank');
    };
    info.querySelector('.inquiry-btn').onclick = function(e) {
        e.stopPropagation();
        window.open('https://wa.me/' + CONFIG.WHATSAPP_NUMBER + '?text=' + WHATSAPP_TEMPLATES.inquiry(product.name, priceText), '_blank');
    };

    card.appendChild(imgDiv);
    card.appendChild(info);
    card.onclick = function() { openQuickView(product); };
    return card;
}

function openQuickView(product) {
    var modal = document.getElementById('quickViewModal');
    var body = document.getElementById('modalBody');
    if (!modal || !body) return;
    var price = parseFloat(product.price);
    var priceText = !isNaN(price) ? price.toLocaleString('ar-SD') + ' ' + CONFIG.CURRENCY : '---';
    var oMsg = WHATSAPP_TEMPLATES.order(product.name, priceText);
    var iMsg = WHATSAPP_TEMPLATES.inquiry(product.name, priceText);

    body.innerHTML = (product.image_url ? '<img src="' + product.image_url + '" class="modal-image">' : '<div class="modal-image" style="display:flex;align-items:center;justify-content:center;font-size:5rem;">📱</div>') +
        '<h2 class="modal-name">' + (product.name || '') + '</h2>' +
        '<div class="modal-price">' + priceText + '</div>' +
        '<p class="modal-description">' + (product.description || '') + '</p>' +
        '<button class="modal-whatsapp-btn" onclick="window.open(\'https://wa.me/' + CONFIG.WHATSAPP_NUMBER + '?text=' + oMsg + '\',\'_blank\')">🛒 اطلب الآن</button>';

    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function initModal() {
    var modal = document.getElementById('quickViewModal');
    var closeBtn = document.getElementById('closeModal');
    if (!modal || !closeBtn) return;
    closeBtn.onclick = function() { modal.classList.remove('active'); document.body.style.overflow = ''; };
    modal.onclick = function(e) { if (e.target === modal) { modal.classList.remove('active'); document.body.style.overflow = ''; } };
}

function initSearch() {
    var input = document.getElementById('searchInput');
    if (!input) return;
    input.addEventListener('input', function() {
        var term = input.value.trim().toLowerCase();
        filteredProducts = term === '' ? allProducts.slice() : allProducts.filter(function(p) {
            return (p.name || '').toLowerCase().indexOf(term) > -1;
        });
        applySorting();
        renderProducts(filteredProducts);
    });
}

function initSortButtons() {
    document.querySelectorAll('.sort-btn').forEach(function(btn) {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.sort-btn').forEach(function(b) { b.classList.remove('active'); });
            this.classList.add('active');
            currentSort = this.getAttribute('data-sort');
            applySorting();
            renderProducts(filteredProducts);
        });
    });
}

function applySorting() {
    if (currentSort === 'newest') filteredProducts.sort(function(a, b) { return new Date(b.created_at || 0) - new Date(a.created_at || 0); });
    else if (currentSort === 'price-low') filteredProducts.sort(function(a, b) { return (parseFloat(a.price) || 0) - (parseFloat(b.price) || 0); });
    else if (currentSort === 'price-high') filteredProducts.sort(function(a, b) { return (parseFloat(b.price) || 0) - (parseFloat(a.price) || 0); });
}

function initNavigation() {
    var toggle = document.getElementById('menuToggle');
    var nav = document.querySelector('.nav-links');
    if (!toggle || !nav) return;
    toggle.onclick = function(e) { e.stopPropagation(); nav.classList.toggle('active'); toggle.textContent = nav.classList.contains('active') ? '✕' : '☰'; };
    nav.querySelectorAll('a').forEach(function(a) { a.onclick = function() { nav.classList.remove('active'); toggle.textContent = '☰'; }; });
}

function initScrollSpy() {
    var links = document.querySelectorAll('.nav-link');
    window.addEventListener('scroll', function() {
        var current = '';
        document.querySelectorAll('section[id]').forEach(function(s) { if (window.scrollY >= s.offsetTop - 150) current = s.id; });
        links.forEach(function(l) { l.classList.toggle('active', l.getAttribute('href') === '#' + current); });
    });
}

function initLanguageToggle() {
    var btn = document.getElementById('langToggle');
    if (!btn) return;
    btn.onclick = function() {
        if (currentLang === 'ar') { currentLang = 'en'; btn.textContent = 'AR'; } else { location.reload(); }
    };
}

// ============================================
// ADMIN PAGE - SIMPLE & NO HANG
// ============================================
function initAdminPage() {
    console.log('🔐 Admin Init...');

    var loginScreen = document.getElementById('loginScreen');
    var dashboardScreen = document.getElementById('dashboardScreen');
    var loginForm = document.getElementById('loginForm');
    var loginError = document.getElementById('loginError');
    var loginButton = document.getElementById('loginButton');
    var logoutBtn = document.getElementById('logoutBtn');
    var adminEmailEl = document.getElementById('adminEmail');
    var addProductForm = document.getElementById('addProductForm');
    var formSuccess = document.getElementById('formSuccess');
    var formError = document.getElementById('formError');
    var submitBtn = document.getElementById('submitBtn');
    var productsTableBody = document.getElementById('productsTableBody');
    var productsCount = document.getElementById('productsCount');
    var loadingOverlay = document.getElementById('loadingOverlay');
    var productImageInput = document.getElementById('productImageInput');
    var imagePreviewEl = document.getElementById('imagePreview');
    var fileNameEl = document.getElementById('fileName');

    function showLogin() {
        if (loginScreen) loginScreen.style.display = 'block';
        if (dashboardScreen) { dashboardScreen.style.display = 'none'; dashboardScreen.classList.remove('active'); }
    }

    function showDashboard() {
        if (loginScreen) loginScreen.style.display = 'none';
        if (dashboardScreen) { dashboardScreen.style.display = 'block'; dashboardScreen.classList.add('active'); }
        if (adminEmailEl && adminSession) adminEmailEl.textContent = adminSession.user.email;
        loadProductsTable();
    }

    function showLoading() {
        if (loadingOverlay) loadingOverlay.classList.add('active');
    }

    function hideLoading() {
        if (loadingOverlay) loadingOverlay.classList.remove('active');
    }

    // Check session
    if (supabaseClient) {
        supabaseClient.auth.getSession().then(function(result) {
            if (result.data && result.data.session) {
                adminSession = result.data.session;
                showDashboard();
            } else {
                showLogin();
            }
        }).catch(function() {
            showLogin();
        });
    } else {
        showLogin();
    }

    // Login
    if (loginForm) {
        loginForm.addEventListener('submit', function(e) {
            e.preventDefault();
            var email = document.getElementById('email').value.trim();
            var password = document.getElementById('password').value;

            if (loginError) loginError.classList.remove('show');
            if (!email || !password) {
                if (loginError) { loginError.textContent = 'أدخل الإيميل والباسورد'; loginError.classList.add('show'); }
                return;
            }

            if (loginButton) { loginButton.disabled = true; loginButton.textContent = 'جاري...'; }
            showLoading();

            supabaseClient.auth.signInWithPassword({ email: email, password: password }).then(function(result) {
                if (result.error) {
                    if (loginError) { loginError.textContent = 'بيانات خاطئة'; loginError.classList.add('show'); }
                    if (loginButton) { loginButton.disabled = false; loginButton.textContent = 'تسجيل الدخول'; }
                    hideLoading();
                    return;
                }
                adminSession = result.data.session;
                showDashboard();
                hideLoading();
            }).catch(function(err) {
                console.error(err);
                if (loginButton) { loginButton.disabled = false; loginButton.textContent = 'تسجيل الدخول'; }
                hideLoading();
            });
        });
    }

    // Logout
    if (logoutBtn) {
        logoutBtn.addEventListener('click', function() {
            if (!confirm('تسجيل الخروج؟')) return;
            showLoading();
            supabaseClient.auth.signOut().then(function() {
                adminSession = null;
                showLogin();
                hideLoading();
            });
        });
    }

    // Load table
    function loadProductsTable() {
        if (!productsTableBody || !productsCount || !supabaseClient) return;

        supabaseClient.from('products').select('*').order('created_at', { ascending: false }).then(function(result) {
            if (result.error) { console.error(result.error); return; }
            var data = result.data;
            productsCount.textContent = data.length;
            productsTableBody.innerHTML = '';

            if (data.length === 0) {
                productsTableBody.innerHTML = '<tr><td colspan="4" style="text-align:center;padding:2rem;">📭 لا توجد منتجات</td></tr>';
                return;
            }

            data.forEach(function(p) {
                var row = document.createElement('tr');

                var imgTd = document.createElement('td');
                if (p.image_url) {
                    var img = document.createElement('img');
                    img.src = p.image_url;
                    img.className = 'product-thumb';
                    img.onerror = function() { imgTd.innerHTML = '<div class="no-image">📱</div>'; };
                    imgTd.appendChild(img);
                } else {
                    imgTd.innerHTML = '<div class="no-image">📱</div>';
                }

                var nameTd = document.createElement('td');
                nameTd.textContent = p.name;

                var priceTd = document.createElement('td');
                priceTd.className = 'price-tag';
                var price = parseFloat(p.price);
                priceTd.textContent = !isNaN(price) ? price.toLocaleString('ar-SD') + ' ج' : '-';

                var delTd = document.createElement('td');
                var delBtn = document.createElement('button');
                delBtn.className = 'delete-btn';
                delBtn.textContent = '🗑️';
                delBtn.onclick = function() {
                    if (!confirm('حذف "' + p.name + '"؟')) return;
                    showLoading();
                    supabaseClient.from('products').delete().eq('id', p.id).then(function() {
                        loadProductsTable();
                        hideLoading();
                    }).catch(function() {
                        alert('خطأ');
                        hideLoading();
                    });
                };
                delTd.appendChild(delBtn);

                row.appendChild(imgTd);
                row.appendChild(nameTd);
                row.appendChild(priceTd);
                row.appendChild(delTd);
                productsTableBody.appendChild(row);
            });
        });
    }

    // Image preview
    if (productImageInput) {
        productImageInput.addEventListener('change', function() {
            var file = this.files[0];
            if (!file) return;
            if (file.size > 5 * 1024 * 1024) { alert('حجم كبير! أقصى 5MB'); this.value = ''; return; }
            if (fileNameEl) { fileNameEl.textContent = '📎 ' + file.name; fileNameEl.classList.add('show'); }
            var reader = new FileReader();
            reader.onload = function(ev) {
                if (imagePreviewEl) { imagePreviewEl.src = ev.target.result; imagePreviewEl.classList.add('show'); }
            };
            reader.readAsDataURL(file);
        });
    }

    // Add product - FIXED: NO HANG
    if (addProductForm) {
        addProductForm.addEventListener('submit', function(e) {
            e.preventDefault();

            if (formSuccess) formSuccess.classList.remove('show');
            if (formError) formError.classList.remove('show');

            var name = document.getElementById('productName').value.trim();
            var price = parseFloat(document.getElementById('productPrice').value);
            var description = document.getElementById('productDescription').value.trim();
            var imageFile = productImageInput ? productImageInput.files[0] : null;

            // Validate
            if (!name || !price || price <= 0) {
                if (formError) { formError.textContent = 'تأكد من الاسم والسعر'; formError.classList.add('show'); }
                return;
            }

            if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'جاري...'; }
            showLoading();

            // Function to save product
            function saveProduct(imageUrl) {
                supabaseClient.from('products').insert([{
                    name: name,
                    price: price,
                    description: description || null,
                    image_url: imageUrl
                }]).then(function(result) {
                    if (result.error) {
                        if (formError) { formError.textContent = 'خطأ في الحفظ: ' + result.error.message; formError.classList.add('show'); }
                        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = '✅ إضافة المنتج'; }
                        hideLoading();
                        return;
                    }

                    // Success!
                    if (formSuccess) { formSuccess.textContent = '✅ تمت الإضافة بنجاح!'; formSuccess.classList.add('show'); }
                    addProductForm.reset();
                    if (fileNameEl) { fileNameEl.classList.remove('show'); fileNameEl.textContent = ''; }
                    if (imagePreviewEl) { imagePreviewEl.classList.remove('show'); imagePreviewEl.src = ''; }
                    loadProductsTable();

                    if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = '✅ إضافة المنتج'; }
                    hideLoading();

                    setTimeout(function() {
                        if (formSuccess) formSuccess.classList.remove('show');
                    }, 2000);
                }).catch(function(err) {
                    console.error(err);
                    if (formError) { formError.textContent = 'خطأ غير متوقع'; formError.classList.add('show'); }
                    if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = '✅ إضافة المنتج'; }
                    hideLoading();
                });
            }

            // If image exists, upload first
            if (imageFile) {
                var uniqueName = Date.now() + '-' + Math.random().toString(36).substring(2, 8) + '.' + imageFile.name.split('.').pop();

                supabaseClient.storage.from(CONFIG.STORAGE_BUCKET).upload(uniqueName, imageFile, {
                    cacheControl: '3600',
                    upsert: false
                }).then(function(uploadResult) {
                    if (uploadResult.error) {
                        if (formError) { formError.textContent = 'فشل رفع الصورة: ' + uploadResult.error.message; formError.classList.add('show'); }
                        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = '✅ إضافة المنتج'; }
                        hideLoading();
                        return;
                    }

                    var publicUrl = supabaseClient.storage.from(CONFIG.STORAGE_BUCKET).getPublicUrl(uploadResult.data.path).data.publicUrl;
                    saveProduct(publicUrl);
                }).catch(function(err) {
                    console.error(err);
                    if (formError) { formError.textContent = 'خطأ في الرفع'; formError.classList.add('show'); }
                    if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = '✅ إضافة المنتج'; }
                    hideLoading();
                });
            } else {
                // No image, save directly
                saveProduct(null);
            }
        });
    }

    console.log('🟢 Admin Ready');
}

console.log('🟢 Store Ready');