// Import the functions you need from the SDKs you need
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.15.0/firebase-app.js";
import { 
  getFirestore, 
  collection, 
  addDoc, 
  onSnapshot, 
  doc, 
  updateDoc, 
  deleteDoc, 
  query, 
  orderBy, 
  serverTimestamp, 
  setDoc,
  increment
} from "https://www.gstatic.com/firebasejs/12.15.0/firebase-firestore.js";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBUkQR9VHa26GlMbZZD2h1FL9rSp4pFwO4",
  authDomain: "todo1-61309.firebaseapp.com",
  projectId: "todo1-61309",
  storageBucket: "todo1-61309.firebasestorage.app",
  messagingSenderId: "486598389649",
  appId: "1:486598389649:web:512039fd47fd96286df430"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// State management
let activeViewer = 'akshaya'; // default viewer
const appStartTime = new Date(); // To ignore historic reaction events

// DOM Elements
const viewerSwitch = document.getElementById('viewerSwitch');
const listAkshaya = document.getElementById('list-akshaya');
const listVarunnan = document.getElementById('list-varunnan');
const formAkshaya = document.getElementById('form-akshaya');
const formVarunnan = document.getElementById('form-varunnan');
const cardAkshaya = document.getElementById('card-akshaya');
const cardVarunnan = document.getElementById('card-varunnan');
const statusAkshaya = document.getElementById('status-akshaya');
const statusVarunnan = document.getElementById('status-varunnan');
const reactionOverlay = document.getElementById('reaction-overlay');
const confettiCanvas = document.getElementById('confetti-canvas');

// Mobile Tabs and Slider Elements
const listTabs = document.getElementById('listTabs');
const tabIndicator = document.getElementById('tabIndicator');
const tabBtns = document.querySelectorAll('.tab-btn');
const sliderWrapper = document.querySelector('.slider-wrapper');

// ----------------------------------------------------
// Confetti System
// ----------------------------------------------------
const ctx = confettiCanvas.getContext('2d');
let particles = [];
let animationId;

function resizeCanvas() {
  confettiCanvas.width = window.innerWidth;
  confettiCanvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

class ConfettiParticle {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.size = Math.random() * 8 + 4;
    this.color = this.getRandomColor();
    this.speedX = Math.random() * 6 - 3;
    this.speedY = Math.random() * -10 - 5;
    this.gravity = 0.3;
    this.rotation = Math.random() * 360;
    this.rotationSpeed = Math.random() * 10 - 5;
  }

  getRandomColor() {
    // Beautiful Lavender and Yellow color choices for confetti
    const colors = [
      '#8B5CF6', '#DDD6FE', '#C084FC', // Lavender palette
      '#FACC15', '#FEF08A', '#FDE047', // Yellow palette
      '#E9D5FF', '#FEF9C3', '#FFD700'
    ];
    return colors[Math.floor(Math.random() * colors.length)];
  }

  update() {
    this.x += this.speedX;
    this.y += this.speedY;
    this.speedY += this.gravity;
    this.rotation += this.rotationSpeed;
  }

  draw() {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate((this.rotation * Math.PI) / 180);
    ctx.fillStyle = this.color;
    ctx.fillRect(-this.size / 2, -this.size / 2, this.size, this.size);
    ctx.restore();
  }
}

function spawnConfetti(originX, originY) {
  for (let i = 0; i < 40; i++) {
    particles.push(new ConfettiParticle(originX, originY));
  }
  if (!animationId) {
    animateConfetti();
  }
}

function animateConfetti() {
  ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
  particles = particles.filter(p => p.y < confettiCanvas.height && p.x > 0 && p.x < confettiCanvas.width);
  
  particles.forEach(p => {
    p.update();
    p.draw();
  });

  if (particles.length > 0) {
    animationId = requestAnimationFrame(animateConfetti);
  } else {
    animationId = null;
  }
}

// ----------------------------------------------------
// Realtime Floating Hearts/Emoji Cheers
// ----------------------------------------------------
function spawnFloatingHeart(columnOwner) {
  const heart = document.createElement('div');
  heart.className = 'floating-heart';
  heart.innerHTML = ['❤️', '💖', '✨', '👏', '🌟', '🦄'][Math.floor(Math.random() * 6)];
  
  // Decide screen column coordinates
  const leftOffset = columnOwner === 'akshaya' ? 0.25 : 0.75;
  const startX = window.innerWidth * leftOffset + (Math.random() * 80 - 40);
  const startY = window.innerHeight * 0.7 + (Math.random() * 50 - 25);
  
  heart.style.left = `${startX}px`;
  heart.style.top = `${startY}px`;
  heart.style.setProperty('--rot', `${Math.random() * 90 - 45}deg`);
  
  reactionOverlay.appendChild(heart);
  
  // Clean up element after animation
  setTimeout(() => {
    heart.remove();
  }, 2000);
}

// ----------------------------------------------------
// User presence (Online state syncing)
// ----------------------------------------------------
function updatePresence() {
  const presenceRef = doc(db, 'presence', activeViewer);
  setDoc(presenceRef, {
    active: true,
    lastSeen: serverTimestamp()
  }, { merge: true });
}

// Start presence heartbeat (every 10s)
setInterval(updatePresence, 10000);
updatePresence();

// Listen to presence updates of both friends
onSnapshot(collection(db, 'presence'), (snapshot) => {
  snapshot.forEach((doc) => {
    const data = doc.data();
    const friendId = doc.id;
    const isOnline = data.lastSeen && (new Date() - data.lastSeen.toDate() < 30000); // active within 30 seconds
    
    const statusEl = document.getElementById(`status-${friendId}`);
    if (statusEl) {
      if (isOnline) {
        statusEl.innerHTML = `<i class="fa-solid fa-circle-dot" style="color: #10B981;"></i> Active now`;
      } else {
        statusEl.innerHTML = `<i class="fa-solid fa-circle-dot" style="color: #9CA3AF;"></i> Offline`;
      }
    }
  });
});

// ----------------------------------------------------
// Mobile Slider & Tab Switching Logic
// ----------------------------------------------------
function switchToTab(tabOwner) {
  tabBtns.forEach(btn => {
    if (btn.dataset.tab === tabOwner) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });

  // Slide Segmented Control background pill
  if (tabOwner === 'varunnan') {
    tabIndicator.style.transform = 'translateX(100%)';
    sliderWrapper.classList.add('show-varunnan');
  } else {
    tabIndicator.style.transform = 'translateX(0)';
    sliderWrapper.classList.remove('show-varunnan');
  }
}

// Bind mobile tab buttons click events
tabBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    switchToTab(btn.dataset.tab);
  });
});

// ----------------------------------------------------
// Active Viewer Switcher
// ----------------------------------------------------
viewerSwitch.addEventListener('click', (e) => {
  const btn = e.target.closest('.viewer-btn');
  if (!btn) return;

  // Toggle buttons styling
  document.querySelectorAll('.viewer-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');

  // Change activeViewer state
  activeViewer = btn.dataset.friend;

  // Update card active styling
  if (activeViewer === 'akshaya') {
    cardAkshaya.classList.add('active-friend');
    cardVarunnan.classList.remove('active-friend');
    // Automatically switch tabs for mobile layout
    switchToTab('akshaya');
  } else {
    cardVarunnan.classList.add('active-friend');
    cardAkshaya.classList.remove('active-friend');
    // Automatically switch tabs for mobile layout
    switchToTab('varunnan');
  }

  // Update presence immediately
  updatePresence();
});

// ----------------------------------------------------
// Todo List Functionality
// ----------------------------------------------------

// Form Submit: Add Todo
async function handleFormSubmit(e, owner) {
  e.preventDefault();
  const input = e.target.querySelector('.task-input');
  const text = input.value.trim();
  if (!text) return;

  try {
    await addDoc(collection(db, 'todos'), {
      text: text,
      owner: owner,
      completed: false,
      cheers: 0,
      createdAt: serverTimestamp()
    });
    input.value = '';
  } catch (err) {
    console.error("Error adding todo: ", err);
  }
}

formAkshaya.addEventListener('submit', (e) => handleFormSubmit(e, 'akshaya'));
formVarunnan.addEventListener('submit', (e) => handleFormSubmit(e, 'varunnan'));

// Toggle Completed State
async function toggleTodo(id, currentCompleted, clientX, clientY) {
  try {
    const newCompleted = !currentCompleted;
    await updateDoc(doc(db, 'todos', id), {
      completed: newCompleted
    });
    if (newCompleted) {
      spawnConfetti(clientX || window.innerWidth / 2, clientY || window.innerHeight / 2);
    }
  } catch (err) {
    console.error("Error toggling todo: ", err);
  }
}

// Delete Todo
async function deleteTodo(id) {
  try {
    await deleteDoc(doc(db, 'todos', id));
  } catch (err) {
    console.error("Error deleting todo: ", err);
  }
}

// Send Cheer (Hearts Reaction)
async function sendCheer(todoId, columnOwner) {
  try {
    // 1. Update counter in todo document
    await updateDoc(doc(db, 'todos', todoId), {
      cheers: increment(1)
    });

    // 2. Log a cheer event to trigger real-time floating heart for the other user
    await addDoc(collection(db, 'cheers_events'), {
      todoId: todoId,
      columnOwner: columnOwner,
      sender: activeViewer,
      timestamp: serverTimestamp()
    });
  } catch (err) {
    console.error("Error cheering todo: ", err);
  }
}

// Listen to real-time cheer events for floating animations
const cheerEventsQuery = query(
  collection(db, 'cheers_events'),
  orderBy('timestamp', 'desc')
);

// We keep track of animation events we've already rendered locally
const renderedCheerEvents = new Set();

onSnapshot(cheerEventsQuery, (snapshot) => {
  snapshot.docChanges().forEach((change) => {
    if (change.type === 'added') {
      const data = change.doc.data();
      // Only animate if event has a timestamp and is newer than our app start time, and we haven't rendered it yet
      if (data.timestamp && data.timestamp.toDate() > appStartTime && !renderedCheerEvents.has(change.doc.id)) {
        renderedCheerEvents.add(change.doc.id);
        spawnFloatingHeart(data.columnOwner);
      }
    }
  });
});

// Render Tasks List Real-time
const todosQuery = query(collection(db, 'todos'), orderBy('createdAt', 'asc'));

onSnapshot(todosQuery, (snapshot) => {
  // Clear lists
  listAkshaya.innerHTML = '';
  listVarunnan.innerHTML = '';

  let countAkshaya = 0;
  let countVarunnan = 0;

  snapshot.forEach((todoDoc) => {
    const todo = todoDoc.data();
    const id = todoDoc.id;

    // Create item DOM structure
    const li = document.createElement('li');
    li.className = `task-item ${todo.completed ? 'completed' : ''}`;
    
    // Checkbox elements
    const checkboxContainer = document.createElement('label');
    checkboxContainer.className = 'checkbox-container';
    
    const checkboxInput = document.createElement('input');
    checkboxInput.type = 'checkbox';
    checkboxInput.checked = todo.completed;
    
    // Toggle task execution on click
    checkboxContainer.addEventListener('click', (e) => {
      e.stopPropagation();
    });
    
    checkboxInput.addEventListener('change', (e) => {
      toggleTodo(id, todo.completed, e.clientX, e.clientY);
    });

    const checkmarkSpan = document.createElement('span');
    checkmarkSpan.className = 'checkmark';
    
    checkboxContainer.appendChild(checkboxInput);
    checkboxContainer.appendChild(checkmarkSpan);

    // Left info (checkbox + text)
    const leftDiv = document.createElement('div');
    leftDiv.className = 'task-item-left';
    leftDiv.appendChild(checkboxContainer);

    const textSpan = document.createElement('span');
    textSpan.className = 'task-text';
    textSpan.textContent = todo.text;
    leftDiv.appendChild(textSpan);

    // Clicking anywhere on the text toggles it
    leftDiv.addEventListener('click', (e) => {
      if (e.target.tagName !== 'INPUT' && e.target.tagName !== 'SPAN' || e.target === textSpan) {
        toggleTodo(id, todo.completed, e.clientX, e.clientY);
      }
    });

    // Right actions (Cheer + Delete)
    const rightActions = document.createElement('div');
    rightActions.className = 'task-actions';

    // Cheer Button
    const cheerBtn = document.createElement('button');
    cheerBtn.className = `action-btn cheer-btn ${todo.cheers > 0 ? 'has-cheered' : ''}`;
    cheerBtn.innerHTML = `<i class="fa-solid fa-heart"></i>`;
    cheerBtn.title = "Send Cheer!";
    
    if (todo.cheers > 0) {
      const badge = document.createElement('span');
      badge.className = 'cheer-count';
      badge.textContent = todo.cheers;
      cheerBtn.appendChild(badge);
    }

    cheerBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      sendCheer(id, todo.owner);
    });

    // Delete Button
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'action-btn delete-btn';
    deleteBtn.innerHTML = `<i class="fa-solid fa-trash"></i>`;
    deleteBtn.title = "Delete Task";
    deleteBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      deleteTodo(id);
    });

    rightActions.appendChild(cheerBtn);
    rightActions.appendChild(deleteBtn);

    li.appendChild(leftDiv);
    li.appendChild(rightActions);

    // Append to respective list
    if (todo.owner === 'akshaya') {
      listAkshaya.appendChild(li);
      countAkshaya++;
    } else {
      listVarunnan.appendChild(li);
      countVarunnan++;
    }
  });

  // Render empty state if no tasks
  if (countAkshaya === 0) {
    listAkshaya.innerHTML = `
      <div class="empty-state">
        <i class="fa-solid fa-wand-magic-sparkles"></i>
        <span>No tasks yet. Make a start!</span>
      </div>
    `;
  }
  if (countVarunnan === 0) {
    listVarunnan.innerHTML = `
      <div class="empty-state">
        <i class="fa-solid fa-wand-magic-sparkles"></i>
        <span>No tasks yet. Make a start!</span>
      </div>
    `;
  }
});
