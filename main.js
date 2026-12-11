// small database para sa user progress at settings
const DATA_KEY = "syntaxisData";

function getData() {
    const savedData = localStorage.getItem(DATA_KEY);

    if (savedData) {
        try {
            return JSON.parse(savedData);
        } catch (error) {
            localStorage.removeItem(DATA_KEY);
        }
    }

    return {
        username: "",
        alignment: "space-between",
        alignmentIndex: 0,
        tasks: [false, false, false, false, false, false],
        currentLesson: 0,
        xp: 0,
        streak: 3,
        studyHours: 0,
        completedLessons: 0,
        completedLessonIds: [],
        lessonReviews: []
    };
}

function saveData(data) {
    localStorage.setItem(DATA_KEY, JSON.stringify(data));
}

let data = getData();

let studySeconds = Number(data.studySeconds) || 0;
let studyTimer = null;

function formatStudyTime(seconds) {
    if (seconds < 60) {
        return seconds + " sec";
    }

    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) {
        return minutes + " min";
    }

    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return remainingMinutes ? hours + "h " + remainingMinutes + "m" : hours + "h";
}

// fill in fields para sa mga user
data.streak = data.streak ?? 3;
data.studyHours = data.studyHours ?? 0;
data.completedLessons = data.completedLessons ?? 0;
data.currentLesson = data.currentLesson ?? 0;

const courses = [
    { name: "HTML Basics", label: "HTML", level: "BEGINNER", description: "Learn tags and make a simple page.", lessonStart: 0, lessonIds: [1, 2, 3, 4], color: "html" },
    { name: "CSS Basics", label: "CSS", level: "BEGINNER", description: "Use colors, fonts and boxes.", lessonStart: 4, lessonIds: [5, 6, 7], color: "css" },
    { name: "JavaScript Basics", label: "JS", level: "NEW", description: "Learn variables and events.", lessonStart: 7, lessonIds: [8], color: "js" }
];

const tasks = [
    { title: "Read HTML lesson", detail: "Lesson 5", xp: 50 },
    { title: "Try CSS code", detail: "Change the layout", xp: 30 },
    { title: "Practice JavaScript", detail: "Test a button event", xp: 40 },
    { title: "Review lesson notes", detail: "Read today's notes", xp: 20 },
    { title: "Complete a quiz", detail: "Answer 3 questions", xp: 50 },
    { title: "Practice tomorrow", detail: "Keep learning", xp: 20 }
];

data.tasks = Array.isArray(data.tasks)
    ? tasks.map((task, index) => Boolean(data.tasks[index]))
    : tasks.map(() => false);

const toast = document.querySelector("#toast");
const loginScreen = document.querySelector("#login-screen");
const loginForm = document.querySelector("#login-form");
const usernameInput = document.querySelector("#username");
const loginMessage = document.querySelector("#login-message");
const appShell = document.querySelector(".app-shell");
const flexPreview = document.querySelector("#flex-preview");
const justifyControl = document.querySelector("#justify-control");
const alignments = ["space-between", "center", "space-around", "flex-start", "flex-end"];
const alignmentMenu = document.querySelector("#alignment-menu");
const justifyValue = document.querySelector("#justify-value");
let toastTimeout;

function showToast(message) {
    toast.textContent = message;
    toast.classList.add("visible");
    window.clearTimeout(toastTimeout);
    toastTimeout = window.setTimeout(() => {
        toast.classList.remove("visible");
    }, 2400);
}

function showUser(name) {
    document.querySelector("#welcome-name").textContent = name;
    document.querySelector("#profile-name").textContent = name;

    document.querySelectorAll(".user-avatar").forEach((avatar) => {
        avatar.textContent = name.charAt(0).toUpperCase();
    });

    updateProfileLevel();
}

function showDashboard() {
    showUser(data.username);
    loginScreen.classList.add("hidden");
    appShell.classList.remove("hidden");

    startStudyTimer();

    const lessonListSection = document.querySelector("#lesson-list-section");
    if (lessonListSection) lessonListSection.style.display = "block";

    const toggle = document.querySelector("#sidebar-toggle");
    if (toggle) toggle.style.display = "grid";
}

function showLogin() {
    stopStudyTimer();
    appShell.classList.add("hidden");
    loginScreen.classList.remove("hidden");

    document.querySelectorAll(".lesson-modal").forEach((modal) => {
        modal.classList.remove("open");
        modal.setAttribute("aria-hidden", "true");
    });

    const lessonListSection = document.querySelector("#lesson-list-section");
    if (lessonListSection) lessonListSection.style.display = "none";

    const toggle = document.querySelector("#sidebar-toggle");
    if (toggle) toggle.style.display = "none";

    usernameInput.value = "";
    loginMessage.textContent = "";
    usernameInput.focus();
}

function renderStats() {
    document.querySelector("#stat-row").innerHTML = `
        <article class="stat-card"><span class="stat-icon purple">◷</span><div><strong>${formatStudyTime(studySeconds)}</strong><small>Time learning</small></div><span class="stat-trend">This session</span></article>
        <article class="stat-card"><span class="stat-icon green">✓</span><div><strong>${data.completedLessons} lessons</strong><small>Finished</small></div><span class="stat-trend">All time</span></article>
        <article class="stat-card"><span class="stat-icon orange">★</span><div><strong>${data.xp.toLocaleString()} XP</strong><small>Practice points</small></div><span class="stat-trend">Keep going</span></article>`;
}

function renderCourses() {
    document.querySelector("#path-grid").innerHTML = courses.map((course) => {
        const completedCount = course.lessonIds.filter((lessonId) => {
            return data.completedLessonIds.includes(lessonId);
        }).length;
        const progressPercent = course.lessonIds.length > 0
            ? Math.round((completedCount / course.lessonIds.length) * 100)
            : 0;

        return `
        <article class="path-card ${course.color}-path" data-course-start="${course.lessonStart}" style="cursor:pointer">
            <div class="path-top"><span class="language-icon ${course.color}-icon">${course.label}</span><span class="path-level">${course.level}</span></div>
            <h3>${course.name}</h3>
            <p>${course.description}</p>
            <div class="path-footer">
                <div class="mini-progress"><span style="width:${progressPercent}%"></span></div>
                <span>${completedCount}/${course.lessonIds.length}</span>
            </div>
        </article>`;
    }).join("");

    document.querySelectorAll(".path-card").forEach((card) => {
        card.addEventListener("click", () => openLesson(Number(card.dataset.courseStart)));
    });
}

function renderTasks() {
    document.querySelector("#task-list").innerHTML = tasks.map((task, index) => `
        <div class="quest-item" role="button" tabindex="0" data-task-index="${index}">
            <span class="quest-check${data.tasks[index] ? " completed" : ""}">${data.tasks[index] ? "✓" : ""}</span>
            <span class="quest-copy"><strong>${task.title}</strong><small>${task.detail}</small></span>
            <span class="xp-reward">+${task.xp} XP</span>
        </div>`).join("");

    document.querySelectorAll(".quest-item").forEach((taskItem) => {
        taskItem.addEventListener("click", () => toggleTask(Number(taskItem.dataset.taskIndex)));
        taskItem.addEventListener("keydown", (event) => {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                toggleTask(Number(taskItem.dataset.taskIndex));
            }
        });
    });
}

function toggleTask(index) {
    data.tasks[index] = !data.tasks[index];
    updateXP();
    saveData(data);
    renderTasks();
    renderStats();
    updateTasks();
    showToast(data.tasks[index] ? "Task finished! Good job." : "Task moved back to the list.");
}

function updateTasks() {
    const completedCount = data.tasks.filter(Boolean).length;
    document.querySelector(".quest-count").textContent = completedCount + " / " + data.tasks.length;
    document.querySelector(".nav-count").textContent = data.tasks.length - completedCount;
}

// accurate progress and XP calculations
data.completedLessonIds = Array.isArray(data.completedLessonIds) ? data.completedLessonIds : [];
data.completedLessons = data.completedLessonIds.length;
data.tasks = tasks.map((task, index) => Boolean(data.tasks?.[index]));
data.studySeconds = Number.isFinite(Number(data.studySeconds)) ? Math.max(0, Number(data.studySeconds)) : 0;
data.currentLesson = Math.min(7, Math.max(0, Number(data.currentLesson) || 0));

// accurate na proggress at lesson completion at XP calculations
data.completedLessonIds = Array.isArray(data.completedLessonIds) ? data.completedLessonIds : [];
data.completedLessons = data.completedLessonIds.length;
data.xp = (data.completedLessonIds.length * 50) + data.tasks.reduce((total, completed, index) => {
    return completed ? total + tasks[index].xp : total;
}, 0);
saveData(data);

function updateProgress() {
    const totalLessons = 8;
    const completedCount = data.completedLessonIds.length;
    const progressLabel = document.querySelector(".progress-label strong");
    const progressTrack = document.querySelector(".progress-track span");

    if (progressLabel) {
        progressLabel.textContent = completedCount + " of " + totalLessons + " lessons";
    }

    if (progressTrack) {
        const percent = totalLessons > 0 ? (completedCount / totalLessons) * 100 : 0;
        progressTrack.style.width = percent + "%";
    }

    data.currentLesson = Math.min(completedCount, totalLessons);
    renderStats();
    renderCourses();
}

function updateStreak() {
    const streakText = document.querySelector("#streak-text");
    if (streakText) {
        streakText.textContent = data.streak + " day streak";
    }
}

function updateStreakDays() {
    const dayElements = document.querySelectorAll("#streak-days span");
    if (!dayElements.length) return;

    const jsDay = new Date().getDay();
    const mondayFirstIndex = jsDay === 0 ? 6 : jsDay - 1;

    dayElements.forEach((day, index) => {
        day.classList.remove("done", "today");

        if (index < mondayFirstIndex) {
            day.classList.add("done");
        } else if (index === mondayFirstIndex) {
            day.classList.add("today");
        }
    });
}

updateStreakDays();

document.querySelector("#streak-button")?.addEventListener("click", () => {
    showToast("You are on a " + data.streak + " day coding streak!");
});

if (data.username) {
    showDashboard();
} else {
    showLogin();
}

renderStats();
renderCourses();
renderTasks();
updateTasks();
updateProgress();
updateProfileLevel();

loginForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const username = usernameInput.value.trim();

    if (!username) {
        loginMessage.textContent = "Please enter your name to continue.";
        usernameInput.focus();
        return;
    }

    data.username = username;
    saveData(data);
    loginMessage.textContent = "";
    showDashboard();
    window.scrollTo(0, 0);
});

document.querySelector("#logout-button").addEventListener("click", () => {
    stopStudyTimer();
    studySeconds = 0;
    data.username = "";
    data.studySeconds = 0;
    data.studyHours = 0;
    saveData(data);
    showLogin();
    renderStats();
});

document.querySelector("#continue-button").addEventListener("click", () => {
    let nextLesson = 0;

    for (let index = 0; index < lessons.length; index++) {
        if (!data.completedLessonIds.includes(index + 1)) {
            nextLesson = index;
            break;
        }
        nextLesson = index + 1;
    }

    openLesson(Math.min(nextLesson, lessons.length - 1));
});

const lessons = [
    {
        title: "HTML Page Structure",
        text: "HTML is used to add text and other items to a webpage.",
        code: "<h1>Hello!</h1>",
        tip: "Tip: Most HTML tags have an opening tag and a closing tag.",
        questions: [
            { question: "Which tag creates a main heading?", answers: ["<h1>", "<p>", "<div>"], correct: 0 },
            { question: "Which tag adds a paragraph?", answers: ["<h2>", "<p>", "<ul>"], correct: 1 },
            { question: "Which character starts an HTML closing tag?", answers: ["/", "#", "*"], correct: 0 }
        ]
    },
    {
        title: "HTML Headings",
        text: "Headings create titles and subtitles. h1 is the biggest heading.",
        code: "<h1>My Website</h1>",
        tip: "Tip: Use h1 once, then use h2 and h3 for smaller titles.",
        questions: [
            { question: "Which heading is the biggest?", answers: ["<h3>", "<h1>", "<h6>"], correct: 1 },
            { question: "Which heading is smaller than h2?", answers: ["<h1>", "<h3>", "<head>"], correct: 1 },
            { question: "What does h1 usually show?", answers: ["Main title", "An image", "A link"], correct: 0 }
        ]
    },
    {
        title: "HTML Lists",
        text: "Lists are used to show items in order or as bullet points.",
        code: "<ul>\n  <li>HTML</li>\n  <li>CSS</li>\n</ul>",
        tip: "Tip: ul creates bullets and ol creates numbered lists.",
        questions: [
            { question: "Which tag creates a bulleted list?", answers: ["<ol>", "<ul>", "<li>"], correct: 1 },
            { question: "Which tag creates one list item?", answers: ["<li>", "<ul>", "<item>"], correct: 0 },
            { question: "Which tag creates a numbered list?", answers: ["<ol>", "<ul>", "<list>"], correct: 0 }
        ]
    },
    {
        title: "HTML Links",
        text: "The a tag makes a link to another page or website.",
        code: '<a href="https://example.com">Visit</a>',
        tip: "Tip: The href part tells the link where to go.",
        questions: [
            { question: "Which tag creates a link?", answers: ["<a>", "<link>", "<p>"], correct: 0 },
            { question: "What is href used for?", answers: ["Link address", "Text color", "Font size"], correct: 0 },
            { question: "Where does the link text go?", answers: ["Inside the a tags", "In the browser title", "In CSS only"], correct: 0 }
        ]
    },
    {
        title: "CSS Colors",
        text: "CSS changes the color and appearance of HTML elements.",
        code: "h1 {\n  color: blue;\n}",
        tip: "Tip: You can use names like blue or hex codes like #40547e.",
        questions: [
            { question: "Which CSS property changes text color?", answers: ["font-size", "color", "border"], correct: 1 },
            { question: "Which value is a CSS color?", answers: ["blue", "h1", "padding"], correct: 0 },
            { question: "What symbol ends a CSS declaration?", answers: [";", "#", "<"], correct: 0 }
        ]
    },
    {
        title: "CSS Boxes",
        text: "Padding adds space inside a box. Margin adds space outside it.",
        code: ".box {\n  padding: 15px;\n  margin: 10px;\n}",
        tip: "Tip: Padding is inside the border, and margin is outside it.",
        questions: [
            { question: "Which property adds space inside a box?", answers: ["margin", "padding", "color"], correct: 1 },
            { question: "Which property adds space outside a box?", answers: ["margin", "padding", "display"], correct: 0 },
            { question: "What unit is px?", answers: ["Pixels", "Percent", "Rows"], correct: 0 }
        ]
    },
    {
        title: "CSS Flexbox",
        text: "Flexbox helps place boxes in rows or columns.",
        code: ".boxes {\n  display: flex;\n  justify-content: center;\n}",
        tip: "Tip: justify-content changes where boxes sit across a row.",
        questions: [
            { question: "Which property starts Flexbox?", answers: ["display: flex", "text-align", "position"], correct: 0 },
            { question: "Which value puts boxes in the center?", answers: ["center", "left", "start"], correct: 0 },
            { question: "Which property positions items across the row?", answers: ["justify-content", "font-size", "padding"], correct: 0 }
        ]
    },
    {
        title: "JavaScript Buttons",
        text: "JavaScript makes buttons and other parts of a page interactive.",
        code: 'button.addEventListener("click", function () {\n  alert("Hello!");\n});',
        tip: "Tip: Event listeners wait for an action such as a click.",
        questions: [
            { question: "Which JavaScript method listens for clicks?", answers: ["addEventListener", "addColor", "addText"], correct: 0 },
            { question: "What does alert() do?", answers: ["Shows a popup", "Changes CSS", "Creates a list"], correct: 0 },
            { question: "Which event means a button was pressed?", answers: ["click", "color", "flex"], correct: 0 }
        ]
    }
];

let openLessonIndex = 0;
let questionIndex = 0;
let selectedAnswer = null;
let correctAnswers = 0;
let checkedAnswer = false;

function openLesson(index) {
    openLessonIndex = Math.max(0, Math.min(index, lessons.length - 1));
    questionIndex = 0;
    selectedAnswer = null;
    correctAnswers = 0;
    checkedAnswer = false;

    const lesson = lessons[openLessonIndex];
    document.querySelector("#lesson-number").textContent = "Lesson " + (openLessonIndex + 1);
    document.querySelector("#lesson-title").textContent = lesson.title;
    document.querySelector("#lesson-text").textContent = lesson.text;
    document.querySelector("#lesson-code").textContent = lesson.code;
    document.querySelector("#lesson-tip").textContent = lesson.tip;

    showQuestion();

    document.querySelector("#previous-lesson").disabled = openLessonIndex === 0;
    const modal = document.querySelector("#lesson-modal");
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
}

function showQuestion() {
    const lesson = lessons[openLessonIndex];
    const quiz = lesson.questions[questionIndex];

    document.querySelector("#question-number").textContent = "Question " + (questionIndex + 1) + " of " + lesson.questions.length;
    document.querySelector("#question-score").textContent = correctAnswers + " correct";
    document.querySelector("#question-title").textContent = quiz.question;
    document.querySelector("#answer-message").textContent = "";
    document.querySelector("#answer-message").className = "answer-message";

    const answerOptions = document.querySelector("#answer-options");
    answerOptions.innerHTML = "";

    quiz.answers.forEach((answer, index) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "answer-option";
        button.textContent = answer;
        button.dataset.answer = index;

        button.addEventListener("click", () => {
            if (checkedAnswer) return;

            selectedAnswer = index;
            answerOptions.querySelectorAll(".answer-option").forEach((option) => {
                option.classList.remove("selected");
            });
            button.classList.add("selected");
            document.querySelector("#next-question").disabled = false;
            document.querySelector("#answer-message").textContent = "Answer selected. Check it!";
        });

        answerOptions.appendChild(button);
    });

    selectedAnswer = null;
    checkedAnswer = false;
    document.querySelector("#next-question").disabled = true;
    document.querySelector("#next-question").textContent = "Check answer";
}

document.querySelector("#finish-lesson")?.remove();
document.querySelector("#close-lesson").addEventListener("click", () => {
    closeModal(document.querySelector("#lesson-modal"));
});

document.querySelector("#previous-lesson").addEventListener("click", () => {
    if (openLessonIndex > 0) {
        openLesson(openLessonIndex - 1);
    }
});

document.querySelector("#next-question").addEventListener("click", () => {
    const lesson = lessons[openLessonIndex];
    const quiz = lesson.questions[questionIndex];

    if (!checkedAnswer) {
        if (selectedAnswer === null) return;

        checkedAnswer = true;
        const isCorrect = selectedAnswer === quiz.correct;

        document.querySelectorAll(".answer-option").forEach((option, index) => {
            option.classList.remove("selected");
            if (index === quiz.correct) option.classList.add("correct-answer");
            if (index === selectedAnswer && !isCorrect) option.classList.add("wrong-answer");
            option.disabled = true;
        });

        if (isCorrect) {
            correctAnswers++;
            document.querySelector("#answer-message").textContent = "Correct! Good job.";
            document.querySelector("#answer-message").className = "answer-message correct";
        } else {
            document.querySelector("#answer-message").textContent = "Not quite. The correct answer is: " + quiz.answers[quiz.correct];
            document.querySelector("#answer-message").className = "answer-message wrong";
        }

        document.querySelector("#question-score").textContent = correctAnswers + " correct";
        document.querySelector("#next-question").textContent = questionIndex === lesson.questions.length - 1 ? "Finish lesson" : "Next question";
        return;
    }

    if (questionIndex < lesson.questions.length - 1) {
        questionIndex++;
        showQuestion();
    } else {
        const lessonId = openLessonIndex + 1;
        const alreadyCompleted = data.completedLessonIds.includes(lessonId);

        if (!alreadyCompleted) {
            data.completedLessonIds.push(lessonId);
            data.completedLessons = data.completedLessonIds.length;
        }

        updateXP();
        saveData(data);
        updateProgress();
        renderLessonList();
        renderStats();
        renderCourses();

        let nextLessonIndex = -1;

        for (let index = 0; index < lessons.length; index++) {
            if (!data.completedLessonIds.includes(index + 1)) {
                nextLessonIndex = index;
                break;
            }
        }

        if (nextLessonIndex >= 0) {
            showToast(alreadyCompleted
                ? "Lesson reviewed! Opening the next lesson."
                : "Lesson finished! 50 XP added. Opening the next lesson...");

            closeModal(document.querySelector("#lesson-modal"));

            window.setTimeout(() => {
                openLesson(nextLessonIndex);
            }, 450);
        } else {
            showToast("Congratulations! You finished all 8 lessons.");
            closeModal(document.querySelector("#lesson-modal"));
        }
    }
});

const practiceModal = document.querySelector("#practice-modal");

function setAlignment(alignment) {
    if (!alignments.includes(alignment)) return;

    data.alignment = alignment;
    data.alignmentIndex = alignments.indexOf(alignment);
    saveData(data);

    flexPreview.style.justifyContent = alignment;
    document.querySelector("#big-preview").style.justifyContent = alignment;
    document.querySelector("#practice-value").textContent = alignment;
    justifyValue.textContent = alignment;

    document.querySelectorAll("#alignment-menu [data-align]").forEach((option) => {
        option.setAttribute("aria-checked", String(option.dataset.align === alignment));
    });
    document.querySelectorAll(".practice-option").forEach((option) => {
        option.classList.toggle("active", option.dataset.align === alignment);
    });
}

function closeAlignmentMenu(returnFocus = false) {
    alignmentMenu.hidden = true;
    justifyControl.setAttribute("aria-expanded", "false");
    if (returnFocus) justifyControl.focus();
}

justifyControl.addEventListener("click", () => {
    const isOpening = alignmentMenu.hidden;
    alignmentMenu.hidden = !isOpening;
    justifyControl.setAttribute("aria-expanded", String(isOpening));
});

alignmentMenu.querySelectorAll("[data-align]").forEach((option) => {
    option.addEventListener("click", () => {
        setAlignment(option.dataset.align);
        closeAlignmentMenu(true);
    });
});

document.addEventListener("click", (event) => {
    if (!event.target.closest(".alignment-dropdown") && !alignmentMenu.hidden) {
        closeAlignmentMenu();
    }
});

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !alignmentMenu.hidden) {
        closeAlignmentMenu(true);
    }
});

setAlignment(alignments.includes(data.alignment) ? data.alignment : "space-between");

function openPractice() {
    practiceModal.classList.add("open");
    practiceModal.setAttribute("aria-hidden", "false");

    const alignment = data.alignment || "flex-start";
    document.querySelector("#big-preview").style.justifyContent = alignment;
    document.querySelector("#practice-value").textContent = alignment;

    document.querySelectorAll(".practice-option").forEach((option) => {
        option.classList.toggle("active", option.dataset.align === alignment);
    });
}

document.querySelector("#playground-button").addEventListener("click", openPractice);
document.querySelector("#close-practice").addEventListener("click", () => {
    closeModal(practiceModal);
});

document.querySelectorAll(".practice-option").forEach((option) => {
    option.addEventListener("click", () => {
        setAlignment(option.dataset.align);
        showToast("CSS changed to " + option.dataset.align);
    });
});

document.querySelectorAll(".lesson-modal").forEach((modal) => {
    modal.addEventListener("click", (event) => {
        if (event.target === modal) {
            closeModal(modal);
        }
    });
});

window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
        closeModal(document.querySelector("#lesson-modal"));
        closeModal(practiceModal);
    }
});

document.querySelectorAll(".nav-link").forEach((link) => {
    link.addEventListener("click", (event) => {
        document.querySelector(".nav-link.active")?.classList.remove("active");
        link.classList.add("active");

        if (link.textContent.includes("Try Code")) {
            event.preventDefault();
            openPractice();
        }
    });
});

function closeModal(modal) {
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
}

function renderLessonList() {
    const lessonList = document.querySelector("#lesson-list");
    if (!lessonList) return;

    lessonList.innerHTML = lessons.map((lesson, index) => {
        const lessonNumber = index + 1;
        const completed = data.completedLessonIds.includes(lessonNumber);
        let courseName = "JavaScript";

        if (lessonNumber <= 4) courseName = "HTML";
        else if (lessonNumber <= 7) courseName = "CSS";

        return `
            <button class="lesson-list-item${completed ? " completed" : ""}" type="button" data-lesson-index="${index}">
                <span class="lesson-list-check">${completed ? "✓" : lessonNumber}</span>
                <span class="lesson-list-copy">
                    <small>${courseName}</small>
                    <strong>${lesson.title}</strong>
                </span>
                <span class="lesson-list-arrow">→</span>
            </button>`;
    }).join("");

    lessonList.querySelectorAll(".lesson-list-item").forEach((button) => {
        button.addEventListener("click", () => {
            openLesson(Number(button.dataset.lessonIndex));
        });
    });
}

renderLessonList();

const today = new Intl.DateTimeFormat("en", {
    weekday: "long",
    month: "long",
    day: "numeric"
});

document.querySelector(".topbar-date").textContent = today.format(new Date());

const sidebarToggle = document.querySelector("#sidebar-toggle");
const mobileSidebarClose = document.querySelector("#mobile-sidebar-close");

function setSidebarHidden(hidden) {
    const shell = document.querySelector(".app-shell");
    if (!shell || !sidebarToggle) return;

    const currentScroll = window.scrollY;
    shell.classList.toggle("sidebar-hidden", hidden);
    sidebarToggle.setAttribute("aria-expanded", hidden ? "false" : "true");
    sidebarToggle.setAttribute("aria-label", hidden ? "Show navigation" : "Hide navigation");
    localStorage.setItem("syntaxisSidebarHidden", String(hidden));

    window.requestAnimationFrame(() => {
        window.scrollTo(0, currentScroll);
    });
}

setSidebarHidden(window.innerWidth <= 800);

sidebarToggle?.addEventListener("click", (event) => {
    event.preventDefault();
    const shell = document.querySelector(".app-shell");
    setSidebarHidden(!shell.classList.contains("sidebar-hidden"));
});

mobileSidebarClose?.addEventListener("click", (event) => {
    event.preventDefault();
    setSidebarHidden(true);
});

document.querySelector(".icon-button")?.addEventListener("click", () => {
    showToast("You have no new notifications.");
});

function calculateXP() {
    const lessonXP = data.completedLessonIds.length * 50;
    const taskXP = data.tasks.reduce((total, completed, index) => {
        return completed ? total + tasks[index].xp : total;
    }, 0);

    return lessonXP + taskXP;
}

function updateXP() {
    data.xp = calculateXP();
    saveData(data);
    renderStats();
    updateProfileLevel();
}

function startStudyTimer() {
    if (studyTimer) return;

    studyTimer = window.setInterval(() => {
        if (document.hidden) return;

        const appVisible = !appShell.classList.contains("hidden");
        if (!appVisible) return;

        studySeconds += 1;
        data.studySeconds = studySeconds;
        data.studyHours = studySeconds / 3600;
        saveData(data);
        renderStats();
    }, 1000);
}

function stopStudyTimer() {
    if (!studyTimer) return;

    window.clearInterval(studyTimer);
    studyTimer = null;
}

document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
        stopStudyTimer();
    } else if (data.username && !appShell.classList.contains("hidden")) {
        startStudyTimer();
    }
});

function getLevelFromXP() {
    return Math.max(1, Math.floor(data.xp / 250) + 1);
}

function updateProfileLevel() {
    const levelElement = document.querySelector("#profile-level");
    if (levelElement) {
        levelElement.textContent = "Level " + getLevelFromXP() + " learner";
    }
}

window.addEventListener("resize", () => {
    if (window.innerWidth <= 800) {
        setSidebarHidden(true);
    }
});
