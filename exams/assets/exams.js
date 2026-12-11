
/*
  ABDELWAHAB SAYED
  EXAMS CENTER - QUIZ ENGINE
  Version: 1.0
*/

(function () {
  "use strict";

  const config = window.EXAM_CONFIG;
  const app = document.getElementById("exam-app");

  if (!app) {
    console.error("Exam Engine: Missing #exam-app element.");
    return;
  }

  if (!config || !Array.isArray(config.questions)) {
    app.textContent = "خطأ: لم يتم تحميل بيانات الامتحان.";
    console.error("Exam Engine: Invalid EXAM_CONFIG.");
    return;
  }

  const questions = config.questions;
  const duration = Number(config.durationMinutes) || 90;

  if (!questions.length) {
    app.textContent = "لا توجد أسئلة متاحة في هذا الامتحان.";
    return;
  }

  const validQuestions = questions.every(q =>
    typeof q.question === "string" &&
    Array.isArray(q.options) &&
    q.options.length >= 2 &&
    Number.isInteger(q.answer) &&
    q.answer >= 0 &&
    q.answer < q.options.length
  );

  if (!validQuestions) {
    app.textContent = "توجد مشكلة في بيانات الأسئلة. يرجى مراجعتها.";
    console.error("Exam Engine: Invalid question data.");
    return;
  }

  let current = 0;
  let remaining = duration * 60;
  let submitted = false;
  let timer = null;

  const answers = Array(questions.length).fill(null);
  const marked = Array(questions.length).fill(false);

  const letters = ["أ", "ب", "ج", "د", "هـ", "و"];

  function element(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return String(mins).padStart(2, "0") + ":" +
      String(secs).padStart(2, "0");
  }

  function buildLayout() {
    app.replaceChildren();

    const header = element("div", "exam-header");
    const heading = element("div", "exam-heading");
    heading.append(
      element("h2", "", config.title || "الامتحان"),
      element("p", "", config.subject || "مركز الاختبارات")
    );

    const timerBox = element("div", "exam-timer");
    timerBox.append(
      element("small", "", "الوقت المتبقي"),
      element("strong", "timer-value", formatTime(remaining))
    );

    header.append(heading, timerBox);

    const progressBox = element("div", "exam-progress");
    const progressLabel = element("div", "progress-label");
    const progressText = element("span", "progress-text");
    const progressCount = element("span", "progress-count");

    const progressTrack = element("div", "progress-track");
    const progressFill = element("div", "progress-fill");
    progressTrack.append(progressFill);

    progressBox.append(progressLabel, progressTrack);
    progressLabel.append(progressText, progressCount);

    const body = element("section", "exam-question-area");
    const questionMeta = element("div", "question-meta");
    const questionNumber = element("span", "question-number");
    const difficulty = element("span", "question-difficulty");
    questionMeta.append(questionNumber, difficulty);

    const questionText = element("h3", "question-text");
    const options = element("div", "question-options");

    const controls = element("div", "exam-controls");
    const previous = element("button", "exam-btn secondary", "السابق");
    const mark = element("button", "exam-btn mark-btn", "☆ وضع علامة للمراجعة");
    const next = element("button", "exam-btn primary", "التالي");

    previous.type = mark.type = next.type = "button";
    controls.append(previous, mark, next);

    body.append(questionMeta, questionText, options, controls);

    const navigation = element("section", "exam-navigation");
    navigation.append(element("h3", "", "التنقل بين الأسئلة"));
    const grid = element("div", "question-grid");
    navigation.append(grid);

    const footer = element("div", "exam-submit-area");
    const submit = element("button", "exam-btn submit-btn", "تسليم الامتحان");
    submit.type = "button";
    footer.append(submit);

    app.append(header, progressBox, body, navigation, footer);

    previous.addEventListener("click", () => move(-1));
    next.addEventListener("click", () => move(1));
    mark.addEventListener("click", toggleMark);
    submit.addEventListener("click", () => finish(false));

    return {
      timer: timerBox.querySelector(".timer-value"),
      progressText,
      progressCount,
      progressFill,
      questionNumber,
      difficulty,
      questionText,
      options,
      previous,
      next,
      mark,
      grid,
      submit
    };
  }

  const ui = buildLayout();

  function renderNavigation() {
    ui.grid.replaceChildren();

    questions.forEach((q, index) => {
      const button = element("button", "question-nav", String(index + 1));
      button.type = "button";
      button.setAttribute("aria-label", "السؤال " + (index + 1));

      if (answers[index] !== null) button.classList.add("answered");
      if (marked[index]) button.classList.add("marked");
      if (index === current) button.classList.add("active");

      button.addEventListener("click", () => {
        if (!submitted) {
          current = index;
          renderQuestion();
        }
      });

      ui.grid.append(button);
    });
  }

  function renderQuestion() {
    const q = questions[current];

    ui.questionNumber.textContent =
      "السؤال " + (current + 1) + " من " + questions.length;

    ui.difficulty.textContent = q.difficulty || "سؤال تدريبي";
    ui.questionText.textContent = q.question;
    ui.options.replaceChildren();

    q.options.forEach((option, index) => {
      const label = element("button", "answer-option");
      label.type = "button";

      const letter = element("span", "answer-letter",
        letters[index] || String(index + 1));

      const text = element("span", "answer-text", option);

      label.append(letter, text);

      if (answers[current] === index) {
        label.classList.add("selected");
      }

      if (submitted) {
        label.disabled = true;

        if (index === q.answer) {
          label.classList.add("correct");
        } else if (answers[current] === index) {
          label.classList.add("incorrect");
        }
      } else {
        label.addEventListener("click", () => {
          answers[current] = index;
          renderQuestion();
        });
      }

      ui.options.append(label);
    });

    if (submitted) {
      const feedback = element("div", "answer-feedback");
      const correct = answers[current] === q.answer;

      feedback.classList.add(correct ? "feedback-correct" : "feedback-wrong");
      feedback.append(
        element("strong", "", correct ? "إجابة صحيحة" : "إجابة غير صحيحة"),
        element("p", "", "الإجابة الصحيحة: " + q.options[q.answer]),
        element("p", "", q.explanation || "لا يوجد شرح مضاف لهذا السؤال.")
      );

      ui.options.append(feedback);
    }

    ui.previous.disabled = current === 0 || submitted;
    ui.next.disabled = current === questions.length - 1 || submitted;
    ui.mark.disabled = submitted;

    ui.mark.textContent = marked[current]
      ? "★ إزالة علامة المراجعة"
      : "☆ وضع علامة للمراجعة";

    const answered = answers.filter(a => a !== null).length;
    const percentage = (answered / questions.length) * 100;

    ui.progressText.textContent = "نسبة الإجابة";
    ui.progressCount.textContent =
      answered + " / " + questions.length;

    ui.progressFill.style.width = percentage + "%";

    renderNavigation();
  }

  function move(direction) {
    if (submitted) return;

    const target = current + direction;

    if (target >= 0 && target < questions.length) {
      current = target;
      renderQuestion();
    }
  }

  function toggleMark() {
    if (submitted) return;

    marked[current] = !marked[current];
    renderQuestion();
  }

  function updateTimer() {
    if (submitted) return;

    remaining--;

    ui.timer.textContent = formatTime(remaining);

    if (remaining <= 300) {
      ui.timer.classList.add("timer-warning");
    }

    if (remaining <= 0) {
      finish(true);
    }
  }

  function finish(timeEnded) {
    if (submitted) return;

    const unanswered = answers.filter(a => a === null).length;

    if (!timeEnded) {
      const message = unanswered
        ? "لديك " + unanswered + " سؤال دون إجابة. هل تريد تسليم الامتحان؟"
        : "هل أنت متأكد من تسليم الامتحان؟";

      if (!window.confirm(message)) return;
    }

    submitted = true;
    clearInterval(timer);

    const correct = questions.reduce((total, q, index) => {
      return total + (answers[index] === q.answer ? 1 : 0);
    }, 0);

    const wrong = questions.length - correct;
    const percentage = Math.round((correct / questions.length) * 100);

    showResults({
      correct,
      wrong,
      unanswered,
      percentage,
      timeEnded
    });
  }

  function showResults(result) {
    app.replaceChildren();

    const card = element("section", "exam-results");
    card.append(
      element("div", "result-icon", "🏆"),
      element("h2", "", "انتهى الامتحان"),
      element("p", "result-subtitle",
        result.timeEnded ? "انتهى الوقت وتم تسليم إجاباتك." : "تم تسليم إجاباتك بنجاح.")
    );

    const score = element("div", "result-score");
    score.append(
      element("strong", "", result.percentage + "%"),
      element("span", "", "النسبة المئوية")
    );

    const stats = element("div", "result-stats");
    stats.append(
      element("div", "result-stat", "الإجابات الصحيحة: " + result.correct),
      element("div", "result-stat", "الإجابات الخاطئة: " + result.wrong),
      element("div", "result-stat", "دون إجابة: " + result.unanswered)
    );

    const message = element("p", "result-message",
      result.percentage >= 90 ? "ممتاز! أداء احترافي رائع."
      : result.percentage >= 75 ? "أداء جيد جدًا، استمر في التطور."
      : result.percentage >= 50 ? "نتيجة جيدة، راجع أخطاءك وحاول مجددًا."
      : "تحتاج إلى مراجعة المادة والتدرب أكثر.");

    const review = element("div", "exam-review");
    review.append(element("h3", "", "مراجعة إجابات الامتحان"));

    questions.forEach((q, index) => {
      const item = element("article", "review-item");
      const isCorrect = answers[index] === q.answer;

      item.append(
        element("h4", "", "السؤال " + (index + 1)),
        element("p", "", q.question),
        element("p", "", "إجابتك: " +
          (answers[index] === null ? "لم تتم الإجابة" : q.options[answers[index]])),
        element("p", "", "الإجابة الصحيحة: " + q.options[q.answer]),
        element("p", "review-explanation",
          "الشرح: " + (q.explanation || "لا يوجد شرح مضاف."))
      );

      item.classList.add(isCorrect ? "review-correct" : "review-wrong");
      review.append(item);
    });

    const retry = element("button", "exam-btn primary", "إعادة الامتحان");
    retry.type = "button";
    retry.addEventListener("click", () => window.location.reload());

    card.append(score, stats, message, retry, review);
    app.append(card);

    if (typeof config.onComplete === "function") {
      config.onComplete({
        correct,
        wrong,
        unanswered,
        percentage
      });
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  renderQuestion();
  timer = setInterval(updateTimer, 1000);

  window.ExamEngine = {
    submit: () => finish(false),
    getAnswers: () => answers.slice(),
    getCurrentQuestion: () => current + 1
  };

})();
