document.addEventListener('DOMContentLoaded', () => {
    // Dependencies: firebase-config.js must be loaded

    const form = document.getElementById("signup-form");
    const msgBox = document.getElementById("message");
    const signupBtn = document.getElementById("signup-btn");
    const toggleBtn = document.getElementById("toggle-password");
    const passwordInput = document.getElementById("password");

    // Toggle password
    toggleBtn.addEventListener("click", () => {
        const type = passwordInput.type === "password" ? "text" : "password";
        passwordInput.type = type;
        toggleBtn.innerText = type === "text" ? "Hide Password" : "Show Password";
    });

    function showError(text) {
        msgBox.innerText = text;
        msgBox.classList.add("error");
        msgBox.classList.remove("success");
        msgBox.style.display = 'block';
    }

    function showSuccess(text) {
        msgBox.innerText = text;
        msgBox.classList.add("success");
        msgBox.classList.remove("error");
        msgBox.style.display = 'block';
    }

    function resetBtn() {
        signupBtn.disabled = false;
        signupBtn.innerText = "Create your Chaitanya Mart account";
    }

    form.addEventListener("submit", async function (e) {
        e.preventDefault();
        msgBox.className = 'message-box'; // reset
        msgBox.style.display = 'none';

        if (!window.auth || !window.db) {
            showError("System Error: Firebase not initialized. Please refresh.");
            return;
        }

        signupBtn.disabled = true;
        signupBtn.innerText = "Verifying...";

        const name = document.getElementById("name").value.trim();
        const country = document.getElementById("country").value.trim(); // Note: ID might be 'country'
        const status = document.getElementById("status").value.trim();
        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value.trim();

        if (!email || !password || !name) {
            showError("Please enter all required fields.");
            resetBtn();
            return;
        }

        if (password.length < 6) {
            showError("Password must be at least 6 characters.");
            resetBtn();
            return;
        }

        try {
            // Firebase Sign Up
            const { createUserWithEmailAndPassword, updateProfile } = window.FirebaseAuth;
            const { doc, setDoc } = window.Firestore; // Ensure these are exported in firebase-config.js "Firestore" object

            const userCredential = await createUserWithEmailAndPassword(window.auth, email, password);
            const user = userCredential.user;

            // Update Profile
            await updateProfile(user, { displayName: name });

            // Create User Document in Firestore
            await setDoc(doc(window.db, "users", user.uid), {
                id: user.uid,
                email: email,
                full_name: name,
                country: country || "",
                status: status || "Bronze",
                created_at: new Date().toISOString()
            });

            showSuccess("Account created successfully! Redirecting...");
            signupBtn.innerText = "Redirecting...";

            // Store session info (Firebase handles this, but for app compat)
            localStorage.setItem("sb-user", JSON.stringify({
                id: user.uid,
                email: user.email,
                user_metadata: { full_name: name }
            }));
            // Firebase handles session persistence automatically

            setTimeout(() => {
                window.location.href = "index.html";
            }, 1500);

        } catch (error) {
            console.error(error);
            let msg = error.message;
            if (error.code === 'auth/email-already-in-use') {
                msg = "This email is already registered. Please sign in.";
            } else if (error.code === 'auth/weak-password') {
                msg = "Password should be at least 6 characters.";
            }
            showError(msg);
            resetBtn();
        }
    });
});
