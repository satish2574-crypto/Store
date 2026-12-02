// ==========================================
// CONFIGURATION & SUPABASE SETUP
// ==========================================
const DEFAULT_PASSWORD = "1234";
const CLOUDINARY_CLOUD_NAME = "sbqlhjjy";
const CLOUDINARY_UPLOAD_PRESET = "StorePreset";

const SUPABASE_URL = "https://glbihegkgjktxjfjtuzb.supabase.co";
const SUPABASE_KEY = "sb_publishable_OQLpy7Tn-g0bk8ZUP16Heg_NdOL51RJ";
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

function getOwnerPassword() {
    return localStorage.getItem('store_owner_password') || DEFAULT_PASSWORD;
}

let categories = JSON.parse(localStorage.getItem('store_categories')) || ['General', 'Fancy', 'Groceries', 'Glass'];
let products = [];
let loginHistory = JSON.parse(localStorage.getItem('owner_login_history')) || [];
let cart = [];
let selectedFile = null;
let currentFilter = 'All';
let isOwnerAuthenticated = false;

// ==========================================
// INITIALIZE & LOAD FROM SUPABASE
// ==========================================
async function init() {
    renderCategories();
    await loadProductsFromCloud();
}

async function loadProductsFromCloud() {
    const grid = document.getElementById('customerProductGrid');
    grid.innerHTML = '<p style="color:#aaa; text-align:center;">⏳ Loading products...</p>';

    const { data, error } = await supabaseClient
        .from('products')
        .select('*')
        .order('id', { ascending: false });

    if (error) {
        console.error('Supabase fetch error:', error);
        grid.innerHTML = '<p style="color:#ff5555;">❌ Failed to load products. Check internet connection.</p>';
        return;
    }

    products = data || [];

    // Sync any new categories found in cloud products
    products.forEach(p => {
        if (p.category && !categories.includes(p.category)) {
            categories.push(p.category);
        }
    });
    localStorage.setItem('store_categories', JSON.stringify(categories));

    renderCategories();
    renderCustomerProducts();
    renderOwnerProducts();
}

// ==========================================
// CREATOR DETAILS MODAL
// ==========================================
function openCreatorModal() {
    document.getElementById('creatorModal').style.display = 'flex';
}

// ==========================================
// OWNER LOGIN & NAVIGATION
// ==========================================
function handleOwnerClick() {
    if (isOwnerAuthenticated) {
        switchPanel('owner');
    } else {
        document.getElementById('loginPhone').value = '';
        document.getElementById('loginPass').value = '';
        document.getElementById('loginError').textContent = '';
        document.getElementById('ownerLoginModal').style.display = 'flex';
    }
}

function verifyOwnerLogin() {
    const phone = document.getElementById('loginPhone').value.trim();
    const pass = document.getElementById('loginPass').value.trim();
    const errorBox = document.getElementById('loginError');

    if (phone.length < 10) {
        errorBox.textContent = "⚠️ Please enter a valid 10-digit phone number.";
        return;
    }
    if (pass !== getOwnerPassword()) {
        errorBox.textContent = "❌ Incorrect Password!";
        return;
    }

    const now = new Date().toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' });
    loginHistory.unshift({ phone: phone, time: now });
    localStorage.setItem('owner_login_history', JSON.stringify(loginHistory));

    isOwnerAuthenticated = true;
    closeModals();
    switchPanel('owner');
}

function switchPanel(panelName) {
    document.getElementById('customerPanel').classList.remove('active');
    document.getElementById('ownerPanel').classList.remove('active');
    document.getElementById('btnCustomer').classList.remove('active');
    document.getElementById('btnOwner').classList.remove('active');

    if (panelName === 'customer') {
        document.getElementById('customerPanel').classList.add('active');
        document.getElementById('btnCustomer').classList.add('active');
        renderCustomerProducts();
    } else {
        document.getElementById('ownerPanel').classList.add('active');
        document.getElementById('btnOwner').classList.add('active');
        renderOwnerProducts();
    }
}

// ==========================================
// CHANGE PASSWORD
// ==========================================
function openChangePassModal() {
    document.getElementById('oldPassInput').value = '';
    document.getElementById('newPassInput').value = '';
    document.getElementById('confirmNewPassInput').value = '';
    const msgBox = document.getElementById('changePassMsg');
    msgBox.textContent = '';
    msgBox.style.color = 'var(--error)';
    document.getElementById('changePassModal').style.display = 'flex';
}

function saveNewPassword() {
    const oldPass = document.getElementById('oldPassInput').value.trim();
    const newPass = document.getElementById('newPassInput').value.trim();
    const confirmPass = document.getElementById('confirmNewPassInput').value.trim();
    const msgBox = document.getElementById('changePassMsg');

    if (oldPass !== getOwnerPassword()) {
        msgBox.style.color = 'var(--error)';
        msgBox.textContent = "❌ Old Password is incorrect!";
        return;
    }
    if (newPass.length < 4) {
        msgBox.style.color = 'var(--error)';
        msgBox.textContent = "⚠️ New password must be at least 4 characters.";
        return;
    }
    if (newPass !== confirmPass) {
        msgBox.style.color = 'var(--error)';
        msgBox.textContent = "❌ New passwords do not match!";
        return;
    }

    localStorage.setItem('store_owner_password', newPass);
    msgBox.style.color = 'var(--success)';
    msgBox.textContent = "✅ Password updated successfully!";

    setTimeout(() => {
        closeModals();
    }, 1000);
}

// ==========================================
// LOGIN DETAILS VIEWER
// ==========================================
function openLoginDetailsModal() {
    document.getElementById('detailsPassInput').value = '';
    document.getElementById('detailsPassError').textContent = '';
    document.getElementById('detailsPassSection').style.display = 'block';
    document.getElementById('detailsListSection').style.display = 'none';
    document.getElementById('loginDetailsModal').style.display = 'flex';
}

function verifyDetailsPass() {
    const pass = document.getElementById('detailsPassInput').value.trim();
    const errorBox = document.getElementById('detailsPassError');

    if (pass !== getOwnerPassword()) {
        errorBox.textContent = "❌ Wrong Password!";
        return;
    }

    document.getElementById('detailsPassSection').style.display = 'none';
    document.getElementById('detailsListSection').style.display = 'block';

    const container = document.getElementById('loginLogsContainer');
    if (loginHistory.length === 0) {
        container.innerHTML = '<p style="color:#aaa; text-align:center;">No login records yet.</p>';
        return;
    }

    container.innerHTML = loginHistory.map((log, i) => `
        <div class="log-entry">
            <span><strong>${i + 1}.</strong> 📱 ${log.phone}</span>
            <span style="color:#aaa; font-size:0.78rem;">${log.time}</span>
        </div>
    `).join('');
}

function closeModals() {
    document.getElementById('ownerLoginModal').style.display = 'none';
    document.getElementById('loginDetailsModal').style.display = 'none';
    document.getElementById('changePassModal').style.display = 'none';
    document.getElementById('creatorModal').style.display = 'none';
}

// ==========================================
// CATEGORY MANAGEMENT
// ==========================================
function addCategory() {
    const input = document.getElementById('newCategoryInput');
    const catName = input.value.trim();
    if (catName && !categories.includes(catName)) {
        categories.push(catName);
        localStorage.setItem('store_categories', JSON.stringify(categories));
        input.value = '';
        renderCategories();
        alert(`Category Added: ${catName}`);
    }
}

function renderCategories() {
    const select = document.getElementById('productCategorySelect');
    const filterBar = document.getElementById('categoryFilterBar');

    select.innerHTML = '';
    filterBar.innerHTML = `<button class="filter-chip ${currentFilter === 'All' ? 'active' : ''}" onclick="filterProducts('All')">All</button>`;

    categories.forEach(cat => {
        const opt = document.createElement('option');
        opt.value = cat;
        opt.textContent = cat;
        select.appendChild(opt);

        const chip = document.createElement('button');
        chip.className = `filter-chip ${currentFilter === cat ? 'active' : ''}`;
        chip.textContent = cat;
        chip.onclick = () => filterProducts(cat);
        filterBar.appendChild(chip);
    });
}

// ==========================================
// IMAGE SELECTION & UPLOAD / EDIT PRODUCT
// ==========================================
function handleImageSelect(event) {
    const file = event.target.files[0];
    if (file) {
        selectedFile = file;
        const preview = document.getElementById('imagePreview');
        preview.src = URL.createObjectURL(file);
        preview.style.display = 'block';
    }
}

function showStatus(type, message) {
    const statusBox = document.getElementById('uploadStatus');
    statusBox.style.display = 'block';
    statusBox.className = type === 'success' ? 'status-success' : 'status-error';
    statusBox.textContent = message;
}

async function uploadProduct() {
    const editIndex = parseInt(document.getElementById('editIndex').value);
    const category = document.getElementById('productCategorySelect').value;
    const name = document.getElementById('productName').value.trim();
    const price = parseFloat(document.getElementById('productPrice').value.trim());
    const description = document.getElementById('productDesc').value.trim();

    if (!name || isNaN(price)) {
        showStatus('error', '❌ Unsuccessful: Please enter Product Name and Price!');
        return;
    }

    if (editIndex === -1 && !selectedFile) {
        showStatus('error', '❌ Unsuccessful: Please select or capture a Product Photo!');
        return;
    }

    let imageUrl = editIndex !== -1 ? products[editIndex].image : '';

    try {
        if (selectedFile) {
            showStatus('success', '⏳ Uploading photo to cloud...');
            const formData = new FormData();
            formData.append('file', selectedFile);
            formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);

            const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`, {
                method: 'POST',
                body: formData
            });
            const data = await res.json();
            if (!data.secure_url) throw new Error('Image upload failed');
            imageUrl = data.secure_url;
        }

        showStatus('success', '⏳ Saving product to database...');

        if (editIndex !== -1) {
            const productId = products[editIndex].id;
            const { error } = await supabaseClient
                .from('products')
                .update({ category, name, price, description, image: imageUrl })
                .eq('id', productId);

            if (error) throw error;
            showStatus('success', '✅ Product Updated Successfully across all devices!');
        } else {
            const { error } = await supabaseClient
                .from('products')
                .insert([{ category, name, price, description, image: imageUrl }]);

            if (error) throw error;
            showStatus('success', '✅ Done! Product uploaded & live on all devices!');
        }

        resetForm(false);
        await loadProductsFromCloud();

    } catch (err) {
        console.error(err);
        showStatus('error', '❌ Unsuccessful: Upload failed. Check internet connection.');
    }
}

function editProduct(index) {
    const item = products[index];
    document.getElementById('editIndex').value = index;
    document.getElementById('formTitle').textContent = '✏️ Edit Product';
    document.getElementById('productCategorySelect').value = item.category;
    document.getElementById('productName').value = item.name;
    document.getElementById('productPrice').value = item.price;
    document.getElementById('productDesc').value = item.description || '';

    const preview = document.getElementById('imagePreview');
    preview.src = item.image;
    preview.style.display = 'block';
    selectedFile = null;

    document.getElementById('submitProductBtn').textContent = 'Save Changes';
    document.getElementById('cancelEditBtn').style.display = 'block';
    document.getElementById('uploadStatus').style.display = 'none';

    window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function deleteProduct(index) {
    const item = products[index];
    if (confirm(`Delete "${item.name}"?`)) {
        const { error } = await supabaseClient
            .from('products')
            .delete()
            .eq('id', item.id);

        if (error) {
            alert('❌ Failed to delete product. Check internet connection.');
            console.error(error);
            return;
        }

        await loadProductsFromCloud();
    }
}

function resetForm(hideStatus = true) {
    document.getElementById('editIndex').value = '-1';
    document.getElementById('formTitle').textContent = '2. Add New Product';
    document.getElementById('productName').value = '';
    document.getElementById('productPrice').value = '';
    document.getElementById('productDesc').value = '';
    document.getElementById('imagePreview').style.display = 'none';
    document.getElementById('submitProductBtn').textContent = 'Upload Product';
    document.getElementById('cancelEditBtn').style.display = 'none';
    selectedFile = null;
    if (hideStatus) {
        document.getElementById('uploadStatus').style.display = 'none';
    }
}

// ==========================================
// RENDER LISTS (OWNER & CUSTOMER)
// ==========================================
function renderOwnerProducts() {
    const list = document.getElementById('ownerProductList');
    if (products.length === 0) {
        list.innerHTML = '<p style="color:#aaa; font-size:0.9rem;">No products uploaded yet.</p>';
        return;
    }

    list.innerHTML = products.map((item, index) => `
        <div class="owner-item-row">
            <div class="owner-item-info">
                <img src="${item.image}" alt="${item.name}">
                <div class="owner-item-text">
                    <h4>${item.name} <span style="font-size:0.75rem; color:#aaa;">(${item.category})</span></h4>
                    <p>₹${item.price}</p>
                </div>
            </div>
            <div class="owner-item-actions">
                <button class="edit-btn" onclick="editProduct(${index})">Edit</button>
                <button class="delete-btn" onclick="deleteProduct(${index})">Delete</button>
            </div>
        </div>
    `).join('');
}

function filterProducts(cat) {
    currentFilter = cat;
    renderCategories();
    renderCustomerProducts();
}

function renderCustomerProducts() {
    const grid = document.getElementById('customerProductGrid');
    grid.innerHTML = '';

    const filtered = currentFilter === 'All'
        ? products
        : products.filter(p => p.category === currentFilter);

    if (filtered.length === 0) {
        grid.innerHTML = `<p style="color:#aaa;">No products available in this category yet.</p>`;
        return;
    }

    filtered.forEach(item => {
        const card = document.createElement('div');
        card.className = 'product-card';
                card.innerHTML = `
            <img src="${item.image}" alt="${item.name}" style="cursor: pointer;" onclick="openImageModal('${item.image}', '${item.name.replace(/'/g, "\\'")}', '${item.price}')">
            <div class="product-info">
                <div class="product-cat">${item.category}</div>
                <div class="product-title">${item.name}</div>
                <div class="product-desc">${item.description || ''}</div>
                <div class="product-price">₹${item.price}</div>
                <button class="add-cart-btn" onclick="addToCart('${item.name.replace(/'/g, "\\'")}', ${item.price})">Add to Cart 🛒</button>
                <button class="whatsapp-order-btn" style="margin-top:8px;" onclick="orderViaWhatsApp('${item.name.replace(/'/g, "\\'")}', '${item.price}', '${item.image}')">Order on WhatsApp</button>
            </div>
        `;

        grid.appendChild(card);
    });
}

function addToCart(name, price) {
    cart.push({ name, price });
    document.getElementById('cartCount').textContent = cart.length;
    alert(`${name} (₹${price}) added to Cart!`);
}

// Start App
init();

// Shop Owner WhatsApp Number (Country code 91 tho)
const OWNER_WHATSAPP = "919110389801";

// Full screen modal open chese function
function openImageModal(imageUrl, productName, productPrice) {
  document.getElementById("modalProductImg").src = imageUrl;
  document.getElementById("modalProductName").innerText = productName;
  document.getElementById("modalProductPrice").innerText = "₹" + productPrice;

  // WhatsApp button click event set cheyadam
  const whatsappBtn = document.getElementById("modalWhatsappBtn");
  whatsappBtn.onclick = function () {
    orderViaWhatsApp(productName, productPrice, imageUrl);
  };

  document.getElementById("imageModal").style.display = "flex";
}

// Modal close chese function
function closeImageModal() {
  document.getElementById("imageModal").style.display = "none";
}

// WhatsApp ki order message pampiche function
function orderViaWhatsApp(name, price, imgUrl) {
  const message = `Hello Sri Lakshmi Durga Fancy & General Store,\n\nI want to order this product:\n*Product:* ${name}\n*Price:* ₹${price}\n*Photo:* ${imgUrl}\n\nPlease confirm availability.`;
  
  const encodedMsg = encodeURIComponent(message);
  const whatsappUrl = `https://wa.me/${OWNER_WHATSAPP}?text=${encodedMsg}`;
  
  window.open(whatsappUrl, "_blank");
}

