const firebaseConfig = {
  apiKey: "AIzaSyCCiDECMA8UmTCs7VE82_dYtsY1R8I9nHg",
  authDomain: "aduj-33dec.firebaseapp.com",
  projectId: "aduj-33dec",
  storageBucket: "aduj-33dec.firebasestorage.app",
  messagingSenderId: "572472265472",
  appId: "1:572472265472:web:bc156259407649787a01e5",
  measurementId: "G-H9TMSZS40L",
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const auth = firebase.auth();
const questionsRef = db.collection("questions");

auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL).catch(console.warn);

// DOM elements
const loginArea = document.getElementById("loginArea");
const adminPanel = document.getElementById("adminPanel");
const logoutBtn = document.getElementById("logoutBtn");
const loginBtn = document.getElementById("loginBtn");
const emailInput = document.getElementById("emailInput");
const passwordInput = document.getElementById("passwordInput");
const loginMessage = document.getElementById("loginMessage");
const addBtn = document.getElementById("addQuestionBtn");
const questionInput = document.getElementById("questionInput");
const answerInput = document.getElementById("answerInput");
const bookPageInput = document.getElementById("bookPageInput");
const chapterInput = document.getElementById("chapterInput");
const qnNoInput = document.getElementById("qnNoInput");
const ratingInput = document.getElementById("ratingInput");
const codeInput = document.getElementById("codeInput");               // new
const formMessage = document.getElementById("formMessage");
const adminList = document.getElementById("adminQuestionsList");
const counterBadge = document.getElementById("counterBadge");

// modal elements
const modal = document.getElementById("editModal");
const editQuestion = document.getElementById("editQuestion");
const editAnswer = document.getElementById("editAnswer");
const editBookPage = document.getElementById("editBookPage");
const editChapter = document.getElementById("editChapter");
const editQnNo = document.getElementById("editQnNo");
const editRating = document.getElementById("editRating");
const editCode = document.getElementById("editCode");                 // new
const cancelEditBtn = document.getElementById("cancelEditBtn");
const saveEditBtn = document.getElementById("saveEditBtn");

let currentEditId = null; // store doc id being edited
let unsubscribeAdmin = null;

// Helper: allow Tab key to insert a real tab in textareas
function handleTabInTextarea(e) {
  if (e.key === 'Tab') {
    e.preventDefault();
    const textarea = e.target;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    textarea.value = textarea.value.substring(0, start) + '\t' + textarea.value.substring(end);
    textarea.selectionStart = textarea.selectionEnd = start + 1;
  }
}
codeInput.addEventListener('keydown', handleTabInTextarea);
editCode.addEventListener('keydown', handleTabInTextarea);

function escapeHtml(unsafe) {
  if (unsafe === null || unsafe === undefined) return "";
  const str = String(unsafe);
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// open modal with data
function openEditModal(docId, data) {
  currentEditId = docId;
  editQuestion.value = data.question || "";
  editAnswer.value = data.answer || "";
  editBookPage.value = data.bookPage || "";
  editChapter.value = data.chapter || "";
  editQnNo.value = data.qnNo || "";
  editRating.value = data.rating || "";
  editCode.value = data.code || "";                                   // new
  modal.style.display = "flex";
}

auth.onAuthStateChanged((user) => {
  if (user) {
    loginArea.style.display = "none";
    adminPanel.style.display = "block";
    logoutBtn.style.display = "inline-flex";

    if (unsubscribeAdmin) unsubscribeAdmin();
    unsubscribeAdmin = questionsRef.orderBy("createdAt", "desc").onSnapshot(
      (snapshot) => {
        if (snapshot.empty) {
          adminList.innerHTML = `<div class="empty-state" style="padding:2rem;">📭 no questions yet. add one</div>`;
          counterBadge.innerText = "0";
        } else {
          let html = "";
          snapshot.forEach((doc) => {
            const d = doc.data();
            const docId = doc.id;
            const metaParts = [];
            if (d.bookPage)
              metaParts.push(
                `<span><i class="fas fa-book"></i> p.${escapeHtml(d.bookPage)}</span>`,
              );
            if (d.chapter)
              metaParts.push(
                `<span><i class="fas fa-layer-group"></i> ch.${escapeHtml(d.chapter)}</span>`,
              );
            if (d.qnNo)
              metaParts.push(
                `<span><i class="fas fa-hashtag"></i> Q${escapeHtml(d.qnNo)}</span>`,
              );
            if (d.rating)
              metaParts.push(
                `<span><i class="fas fa-star"></i> ${escapeHtml(d.rating)}/5</span>`,
              );
            const metaHtml = metaParts.length
              ? `<div class="meta">${metaParts.join(" ")}</div>`
              : "";

            // optional code preview
            let codeHtml = '';
            if (d.code) {
              const preview = d.code.length > 50 ? d.code.substring(0,50) + '…' : d.code;
              codeHtml = `<div class="code-preview"><i class="fas fa-code"></i> ${escapeHtml(preview)}</div>`;
            }

            html += `
              <div class="admin-item" data-id="${docId}">
                <div class="item-content">
                  ${metaHtml}
                  <div class="q">${escapeHtml(d.question || "")}</div>
                  <div class="a">${escapeHtml(d.answer || "")}</div>
                  ${codeHtml}
                </div>
                <div class="action-buttons">
                  <button class="edit-btn" data-id="${docId}" title="edit"><i class="fas fa-pencil-alt"></i></button>
                  <button class="delete-btn" data-id="${docId}" title="delete"><i class="fas fa-times"></i></button>
                </div>
              </div>
            `;
          });
          adminList.innerHTML = html;
          counterBadge.innerText = snapshot.size;

          // attach delete listeners
          document.querySelectorAll(".delete-btn").forEach((btn) => {
            btn.addEventListener("click", async (e) => {
              e.stopPropagation();
              const id = btn.getAttribute("data-id");
              if (confirm("Delete this question permanently?")) {
                try {
                  await questionsRef.doc(id).delete();
                } catch (err) {
                  alert("Delete error: " + err.message);
                }
              }
            });
          });

          // attach edit listeners
          document.querySelectorAll(".edit-btn").forEach((btn) => {
            btn.addEventListener("click", (e) => {
              e.stopPropagation();
              const id = btn.getAttribute("data-id");
              const docRef = questionsRef.doc(id);
              docRef
                .get()
                .then((docSnap) => {
                  if (docSnap.exists) {
                    openEditModal(id, docSnap.data());
                  } else {
                    alert("Document not found");
                  }
                })
                .catch((err) => alert(err.message));
            });
          });
        }
      },
      (err) => {
        adminList.innerHTML = `<div class="error-message">${err.message}</div>`;
      },
    );
  } else {
    loginArea.style.display = "block";
    adminPanel.style.display = "none";
    logoutBtn.style.display = "none";
    if (unsubscribeAdmin) {
      unsubscribeAdmin();
      unsubscribeAdmin = null;
    }
  }
});

loginBtn.addEventListener("click", async () => {
  const email = emailInput.value.trim();
  const pass = passwordInput.value.trim();
  if (!email || !pass) {
    loginMessage.textContent = "both fields required";
    loginMessage.className = "message error-message";
    return;
  }
  try {
    await auth.signInWithEmailAndPassword(email, pass);
    loginMessage.textContent = "";
  } catch (err) {
    loginMessage.textContent = "login error: " + err.message;
    loginMessage.className = "message error-message";
  }
});

logoutBtn.addEventListener("click", async () => {
  await auth.signOut();
});

addBtn.addEventListener("click", async () => {
  const question = questionInput.value.trim();
  const answer = answerInput.value.trim();
  const bookPage = bookPageInput.value.trim();
  const chapter = chapterInput.value.trim();
  const qnNo = qnNoInput.value.trim();
  const rating = ratingInput.value.trim();
  const code = codeInput.value.trim() || null;                        // new

  if (!question || !answer) {
    formMessage.innerHTML =
      '<i class="fas fa-exclamation-triangle"></i> question & answer required';
    formMessage.style.color = "#b53b3b";
    return;
  }

  let ratingNum = null;
  if (rating) {
    ratingNum = parseInt(rating, 10);
    if (isNaN(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      formMessage.innerHTML =
        '<i class="fas fa-exclamation-triangle"></i> rating must be 1-5';
      formMessage.style.color = "#b53b3b";
      return;
    }
  }

  try {
    await questionsRef.add({
      question,
      answer,
      bookPage: bookPage || null,
      chapter: chapter || null,
      qnNo: qnNo || null,
      rating: ratingNum,
      code,                                                           // new
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    });
    questionInput.value =
      answerInput.value =
      bookPageInput.value =
      chapterInput.value =
      qnNoInput.value =
      ratingInput.value =
      codeInput.value = "";                                           // clear
    formMessage.innerHTML = '<i class="fas fa-check-circle"></i> added!';
    formMessage.style.color = "#166534";
    setTimeout(() => (formMessage.innerHTML = ""), 2000);
  } catch (err) {
    formMessage.innerHTML =
      '<i class="fas fa-circle-exclamation"></i> ' + err.message;
    formMessage.style.color = "#b53b3b";
  }
});

// modal cancel
cancelEditBtn.addEventListener("click", () => {
  modal.style.display = "none";
  currentEditId = null;
});

// modal save
saveEditBtn.addEventListener("click", async () => {
  if (!currentEditId) return;
  const question = editQuestion.value.trim();
  const answer = editAnswer.value.trim();
  const bookPage = editBookPage.value.trim();
  const chapter = editChapter.value.trim();
  const qnNo = editQnNo.value.trim();
  const rating = editRating.value.trim();
  const code = editCode.value.trim() || null;                         // new

  if (!question || !answer) {
    alert("Question and answer are required");
    return;
  }
  let ratingNum = null;
  if (rating) {
    ratingNum = parseInt(rating, 10);
    if (isNaN(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      alert("Rating must be 1-5");
      return;
    }
  }

  try {
    await questionsRef.doc(currentEditId).update({
      question,
      answer,
      bookPage: bookPage || null,
      chapter: chapter || null,
      qnNo: qnNo || null,
      rating: ratingNum,
      code,                                                           // new
    });
    modal.style.display = "none";
    currentEditId = null;
  } catch (err) {
    alert("Update error: " + err.message);
  }
});

// close modal when clicking outside
window.addEventListener("click", (e) => {
  if (e.target === modal) {
    modal.style.display = "none";
    currentEditId = null;
  }
});