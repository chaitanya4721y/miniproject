
/**
 * chat.js
 * Implements a floating customer support chat widget.
 * Uses localStorage for message persistence (offline-friendly).
 */

document.addEventListener('DOMContentLoaded', () => {
    injectChatStyles();
    injectChatWidget();
    initializeChat();
});

function injectChatStyles() {
    const style = document.createElement('style');
    style.innerHTML = `
        /* Chat Button */
        .chat-widget-btn {
            position: fixed;
            bottom: 20px;
            right: 20px;
            width: 60px;
            height: 60px;
            background-color: #232f3e;
            color: white;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            box-shadow: 0 4px 10px rgba(0,0,0,0.2);
            z-index: 10000;
            transition: transform 0.3s;
        }
        .chat-widget-btn:hover { transform: scale(1.1); }
        
        /* Chat Window */
        .chat-window {
            position: fixed;
            bottom: 90px;
            right: 20px;
            width: 350px;
            height: 450px;
            background: white;
            border-radius: 10px;
            box-shadow: 0 5px 20px rgba(0,0,0,0.2);
            display: flex;
            flex-direction: column;
            z-index: 10000;
            opacity: 0;
            pointer-events: none;
            transform: translateY(20px);
            transition: all 0.3s;
            overflow: hidden;
        }
        .chat-window.open {
            opacity: 1;
            pointer-events: all;
            transform: translateY(0);
        }

        /* Header */
        .chat-header {
            background: #232f3e;
            color: white;
            padding: 15px;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }
        .chat-header h4 { margin: 0; font-size: 1rem; }
        .chat-close { cursor: pointer; font-size: 1.2rem; }

        /* Messages Area */
        .chat-messages {
            flex: 1;
            padding: 15px;
            overflow-y: auto;
            background: #f3f3f3;
            display: flex;
            flex-direction: column;
            gap: 10px;
        }
        
        .message {
            max-width: 80%;
            padding: 8px 12px;
            border-radius: 15px;
            font-size: 0.9rem;
            line-height: 1.4;
        }
        .message.user {
            background: #007185;
            color: white;
            align-self: flex-end;
            border-bottom-right-radius: 2px;
        }
        .message.admin {
            background: #e0e0e0;
            color: #333;
            align-self: flex-start;
            border-bottom-left-radius: 2px;
        }

        /* Input Area */
        .chat-input-area {
            padding: 10px;
            background: white;
            border-top: 1px solid #ddd;
            display: flex;
            gap: 10px;
        }
        .chat-input-area input {
            flex: 1;
            padding: 8px;
            border: 1px solid #ccc;
            border-radius: 20px;
            outline: none;
        }
        .chat-input-area button {
            background: #f0c14b;
            border: 1px solid #a88734;
            color: #111;
            padding: 0 15px;
            border-radius: 20px;
            cursor: pointer;
        }
    `;
    document.head.appendChild(style);
}

function injectChatWidget() {
    const btn = document.createElement('div');
    btn.className = 'chat-widget-btn';
    btn.innerHTML = '<i class="fa-solid fa-comments" style="font-size: 24px;"></i>';
    btn.onclick = toggleChat;

    const chatWin = document.createElement('div');
    chatWin.className = 'chat-window';
    chatWin.id = 'chat-window';
    chatWin.innerHTML = `
        <div class="chat-header">
            <h4>Customer Support</h4>
            <span class="chat-close" onclick="toggleChat()">&times;</span>
        </div>
        <div class="chat-messages" id="chat-messages">
            <div class="message admin">Hello! How can we help you today?</div>
        </div>
        <form class="chat-input-area" id="chat-form">
            <input type="text" id="chat-input" placeholder="Type a message..." required autocomplete="off">
            <button type="submit"><i class="fa-solid fa-paper-plane"></i></button>
        </form>
    `;

    document.body.appendChild(btn);
    document.body.appendChild(chatWin);
}

function toggleChat() {
    const w = document.getElementById('chat-window');
    w.classList.toggle('open');
    if (w.classList.contains('open')) {
        document.getElementById('chat-input').focus();
        scrollToBottom();
    }
}

function scrollToBottom() {
    const c = document.getElementById('chat-messages');
    c.scrollTop = c.scrollHeight;
}

let chatInitialized = false;

async function initializeChat() {
    if (chatInitialized) return;
    chatInitialized = true;

    const messagesContainer = document.getElementById('chat-messages');
    const form = document.getElementById('chat-form');
    const input = document.getElementById('chat-input');

    // Load recent messages from localStorage
    const history = JSON.parse(localStorage.getItem('chat_messages') || '[]');
    history.forEach(msg => {
        appendMessage(msg.message, msg.type);
    });

    // Auto-replies for common questions
    const autoReplies = {
        'order': "You can check your order status on the 'Orders' page. Is there anything specific about your order?",
        'return': "Our return policy allows returns within 30 days. Would you like to initiate a return?",
        'delivery': "Standard delivery takes 5-7 business days. Express delivery takes 2-3 days.",
        'payment': "We accept all major credit/debit cards, UPI, and Cash on Delivery.",
        'help': "I can help with orders, returns, delivery, and payments. What do you need help with?",
    };

    // Send Message
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const text = input.value.trim();
        if (!text) return;

        // Show user message
        appendMessage(text, 'user');
        saveChatMessage(text, 'user');
        input.value = '';

        // Generate auto-reply after a short delay
        setTimeout(() => {
            let reply = "Thank you for reaching out! Our support team will get back to you shortly. For urgent issues, please email support@store.com.";

            const lowerText = text.toLowerCase();
            for (const [keyword, response] of Object.entries(autoReplies)) {
                if (lowerText.includes(keyword)) {
                    reply = response;
                    break;
                }
            }

            appendMessage(reply, 'admin');
            saveChatMessage(reply, 'admin');
        }, 1000);
    });
}

function saveChatMessage(message, type) {
    const history = JSON.parse(localStorage.getItem('chat_messages') || '[]');
    history.push({ message, type, timestamp: new Date().toISOString() });
    // Keep only last 50 messages
    if (history.length > 50) history.splice(0, history.length - 50);
    localStorage.setItem('chat_messages', JSON.stringify(history));
}

function appendMessage(text, type) {
    const div = document.createElement('div');
    div.className = `message ${type}`;
    div.textContent = text;
    document.getElementById('chat-messages').appendChild(div);
    scrollToBottom();
}
