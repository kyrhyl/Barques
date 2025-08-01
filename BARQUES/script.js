// --- Question Navigator and Exam Start Logic (moved from exam.html) ---
document.addEventListener('DOMContentLoaded', function() {
  function renderQuestionNavigator(questions, flaggedQuestions, currentIndex) {
    const nav = document.getElementById('questionNavigator');
    if (!nav) return;
    nav.innerHTML = '';
    questions.forEach((q, i) => {
      const li = document.createElement('li');
      li.textContent = (i + 1);
      li.title = q.question;
      if (flaggedQuestions && flaggedQuestions.has(i)) {
        const flag = document.createElement('span');
        flag.textContent = '🏳️';
        flag.className = 'flagged';
        li.appendChild(document.createTextNode(' '));
        li.appendChild(flag);
      }
      if (i === currentQuestion) {
        li.classList.add('active');
      }
      li.onclick = () => {
        currentQuestion = i;
        showQuestion(currentQuestion);
        renderQuestionNavigator(questions, null, currentQuestion);
      };
      nav.appendChild(li);
    });
  }

  // Initial render
  renderQuestionNavigator(questions, null, currentQuestion);

  // Exam start logic
  const startBtn = document.getElementById('startExamBtn');
  const examMain = document.getElementById('examMain');
  const examStartScreen = document.getElementById('examStartScreen');
  if (startBtn && examMain && examStartScreen) {
    startBtn.addEventListener('click', function() {
      examStartScreen.style.display = 'none';
      examMain.style.display = 'flex';
    });
  }

  // Re-render navigator on question change
  const origShowQuestion = window.showQuestion;
  window.showQuestion = function(index) {
    origShowQuestion(index);
    renderQuestionNavigator(questions, null, index);
  };
});
// Simple countdown timer for exam.html
let hours = 4;
let minutes = 0;
let seconds = 0;

function updateCountdown() {
  const display = document.getElementById("timer");
  if (!display) return;
  display.textContent =
    `${String(hours).padStart(2, '0')}h : ${String(minutes).padStart(2, '0')}m : ${String(seconds).padStart(2, '0')}s`;

  // Decrement logic
  if (hours === 0 && minutes === 0 && seconds === 0) {
    clearInterval(timerInterval);
    display.textContent = "Time's up!";
    return;
  }

  if (seconds === 0) {
    if (minutes === 0) {
      if (hours > 0) {
        hours--;
        minutes = 59;
        seconds = 59;
      }
    } else {
      minutes--;
      seconds = 59;
    }
  } else {
    seconds--;
  }
}

document.addEventListener('DOMContentLoaded', function() {
  updateCountdown(); // initial call
  window.timerInterval = setInterval(updateCountdown, 1000);
});

// Load questions from localStorage only
let questions = [];
try {
  const stored = localStorage.getItem('questions');
  if (stored) {
    questions = JSON.parse(stored);
  }
} catch (e) {}

// Handle answer submission (generate PDF with jsPDF)
document.addEventListener('DOMContentLoaded', function() {
  const submitBtn = document.getElementById('submitAnswersBtn');
  if (submitBtn) {
    submitBtn.onclick = function() {
      saveCurrentAnswer();
      const timestamp = new Date().toLocaleString();
      // Use jsPDF to generate PDF
      const { jsPDF } = window.jspdf || {};
      if (!jsPDF) {
        alert('jsPDF library not loaded. Please ensure jspdf.umd.min.js is present.');
        return;
      }
      const doc = new jsPDF();
      let y = 15;
      doc.setFontSize(16);
      doc.text('Exam Answers', 10, y);
      y += 8;
      doc.setFontSize(10);
      doc.text('Submitted: ' + timestamp, 10, y);
      y += 10;
      questions.forEach((q, i) => {
        doc.setFontSize(12);
        doc.text(`Q${i + 1}:`, 10, y);
        y += 6;
        doc.setFontSize(11);
        // Split question text for long lines
        const qLines = doc.splitTextToSize(q.question, 180);
        doc.text(qLines, 14, y);
        y += qLines.length * 6;
        doc.setFontSize(11);
        doc.text('Answer:', 14, y);
        y += 6;
        const aLines = doc.splitTextToSize(answers[i] || '', 180);
        doc.text(aLines, 18, y);
        y += Math.max(aLines.length, 1) * 7 + 4;
        // Add new page if near bottom
        if (y > 260 && i < questions.length - 1) {
          doc.addPage();
          y = 15;
        }
      });
      doc.save('exam_answers.pdf');
      alert('Answers submitted and PDF downloaded!');
    };
  }
});

let currentQuestion = 0;
const answers = new Array(questions.length).fill("");

function showQuestion(index) {
  const q = questions[index];
  document.querySelector('.exam-question-title').textContent = `Question ${index + 1}`;
  document.querySelector('.exam-question-desc').textContent = q.question;
  const essayBox = document.getElementById('essayBox');
  essayBox.value = answers[index] || "";
  // Disable/enable navigation
  document.getElementById('prevBtn').disabled = index === 0;
  document.getElementById('nextBtn').disabled = index === questions.length - 1;
}

document.addEventListener('DOMContentLoaded', function() {
  // Timer logic (keep existing)
  updateCountdown();
  window.timerInterval = setInterval(updateCountdown, 1000);

  showQuestion(currentQuestion);
  document.getElementById('prevBtn').onclick = function() {
    saveCurrentAnswer();
    if (currentQuestion > 0) {
      currentQuestion--;
      showQuestion(currentQuestion);
    }
  };
  document.getElementById('nextBtn').onclick = function() {
    saveCurrentAnswer();
    if (currentQuestion < questions.length - 1) {
      currentQuestion++;
      showQuestion(currentQuestion);
    }
  };
  document.getElementById('essayBox').oninput = function() {
    answers[currentQuestion] = this.value;
  };
});

function saveCurrentAnswer() {
  const essayBox = document.getElementById('essayBox');
  answers[currentQuestion] = essayBox.value;
}

class ExamplifyQuizApp {
    constructor() {
        this.questions = questions;
        this.currentQuestionIndex = 0;
        this.userAnswers = new Array(this.questions.length).fill(undefined);
        this.flaggedQuestions = new Set();
        this.timeRemaining = 3 * 60 * 60 * 1000; // 3 hours in milliseconds
        this.timerInterval = null;
        this.startTime = new Date();
        this.isReviewMode = false;
        this.examCompleted = false;
        
        this.initializeElements();
        this.bindEvents();
        this.generateQuestionPalette();
        this.loadQuestion();
        // Timer will be started by Start Exam button
        this.timerStarted = false;
        this.updateAllStats();
    }

    startExam() {
        if (!this.timerStarted) {
            this.timerStarted = true;
            this.startSimpleCountdown();
        }
    }

    startSimpleCountdown() {
        // Set initial time (1 hour 30 minutes 0 seconds)
        this.hours = 1;
        this.minutes = 30;
        this.seconds = 0;
        this.updateSimpleCountdown();
        if (this.timerInterval) clearInterval(this.timerInterval);
        this.timerInterval = setInterval(() => this.updateSimpleCountdown(), 1000);
    }

    updateSimpleCountdown() {
        // Always get the latest timer and bar elements
        this.timer = document.getElementById('timer');
        const timerBar = document.getElementById('timerBar');
        if (this.timer) {
            this.timer.textContent = `${String(this.hours).padStart(2, '0')}h : ${String(this.minutes).padStart(2, '0')}m : ${String(this.seconds).padStart(2, '0')}s`;
        }
        // Timer bar update (percent of total 1h30m)
        if (timerBar) {
            const totalSeconds = 1 * 60 * 60 + 30 * 60;
            const remainingSeconds = this.hours * 3600 + this.minutes * 60 + this.seconds;
            const percent = Math.max(0, remainingSeconds / totalSeconds);
            timerBar.style.width = (percent * 100) + '%';
            if (remainingSeconds < 5 * 60) {
                timerBar.style.background = '#e74c3c';
            } else if (remainingSeconds < 30 * 60) {
                timerBar.style.background = '#f39c12';
            } else {
                timerBar.style.background = '#2563eb';
            }
        }
        // Decrement logic
        if (this.hours === 0 && this.minutes === 0 && this.seconds === 0) {
            clearInterval(this.timerInterval);
            if (this.timer) this.timer.textContent = "Time's up!";
            return;
        }
        if (this.seconds === 0) {
            if (this.minutes === 0) {
                if (this.hours > 0) {
                    this.hours--;
                    this.minutes = 59;
                    this.seconds = 59;
                }
            } else {
                this.minutes--;
                this.seconds = 59;
            }
        } else {
            this.seconds--;
        }
    }

    initializeElements() {
        // Main containers
        this.quizContainer = document.getElementById('quizContainer');
        this.reviewScreen = document.getElementById('reviewScreen');
        this.resultsContainer = document.getElementById('resultsContainer');
        this.warningModal = document.getElementById('warningModal');
        
        // Header elements
        this.timer = document.getElementById('timer');
        this.flagBtn = document.getElementById('flagBtn');
        this.reviewModeBtn = document.getElementById('reviewModeBtn');
        
        // Question palette
        this.paletteGrid = document.getElementById('paletteGrid');
        this.showUnanswered = document.getElementById('showUnanswered');
        this.showFlagged = document.getElementById('showFlagged');
        
        // Question elements
        this.questionNumber = document.getElementById('questionNumber');
        this.questionCategory = document.getElementById('questionCategory');
        this.questionText = document.getElementById('questionText');
        this.answersContainer = document.getElementById('answersContainer');
        this.explanationContainer = document.getElementById('explanationContainer');
        this.explanationText = document.getElementById('explanationText');
        this.statusIndicator = document.getElementById('statusIndicator');
        this.statusText = document.getElementById('statusText');
        
        // Navigation
        this.prevBtn = document.getElementById('prevBtn');
        this.nextBtn = document.getElementById('nextBtn');
        this.submitBtn = document.getElementById('submitBtn');
        this.currentPosition = document.getElementById('currentPosition');
        
        // Review screen
        this.answeredCount = document.getElementById('answeredCount');
        this.flaggedCount = document.getElementById('flaggedCount');
        this.unansweredCount = document.getElementById('unansweredCount');
        this.continueBtn = document.getElementById('continueBtn');
        this.finalSubmitBtn = document.getElementById('finalSubmitBtn');
        
        // Results
        this.scorePercentage = document.getElementById('scorePercentage');
        this.correctCount = document.getElementById('correctCount');
        this.incorrectCount = document.getElementById('incorrectCount');
        this.totalCount = document.getElementById('totalCount');
        this.restartBtn = document.getElementById('restartBtn');
        this.reviewAnswersBtn = document.getElementById('reviewAnswersBtn');
        
        // Modal
        this.unansweredWarning = document.getElementById('unansweredWarning');
        this.unansweredCountWarning = document.getElementById('unansweredCountWarning');
        this.cancelSubmitBtn = document.getElementById('cancelSubmitBtn');
        this.confirmSubmitBtn = document.getElementById('confirmSubmitBtn');
    }

    bindEvents() {
        // Navigation
        this.prevBtn.addEventListener('click', () => this.previousQuestion());
        this.nextBtn.addEventListener('click', () => this.nextQuestion());
        this.submitBtn.addEventListener('click', () => this.submitAnswer());
        
        // Header controls
        this.flagBtn.addEventListener('click', () => this.toggleFlag());
        this.reviewModeBtn.addEventListener('click', () => this.enterReviewMode());
        
        // Palette actions
        this.showUnanswered.addEventListener('click', () => this.showUnansweredQuestions());
        this.showFlagged.addEventListener('click', () => this.showFlaggedQuestions());
        
        // Review screen
        this.continueBtn.addEventListener('click', () => this.exitReviewMode());
        this.finalSubmitBtn.addEventListener('click', () => this.showSubmitWarning());
        
        // Results
        this.restartBtn.addEventListener('click', () => this.restartExam());
        this.reviewAnswersBtn.addEventListener('click', () => this.reviewPerformance());
        
        // Modal
        this.cancelSubmitBtn.addEventListener('click', () => this.hideSubmitWarning());
        this.confirmSubmitBtn.addEventListener('click', () => this.submitExam());
    }

    generateQuestionPalette() {
        this.paletteGrid.innerHTML = '';
        
        for (let i = 0; i < this.questions.length; i++) {
            const btn = document.createElement('button');
            btn.className = 'question-number-btn';
            btn.textContent = i + 1;
            btn.dataset.index = i;
            
            btn.addEventListener('click', () => this.goToQuestion(i));
            this.paletteGrid.appendChild(btn);
        }
        
        this.updatePalette();
    }

    updatePalette() {
        const buttons = this.paletteGrid.querySelectorAll('.question-number-btn');
        
        buttons.forEach((btn, index) => {
            btn.classList.remove('current', 'answered', 'flagged');
            
            if (index === this.currentQuestionIndex) {
                btn.classList.add('current');
            }
            
            if (this.userAnswers[index] !== undefined) {
                btn.classList.add('answered');
            }
            
            if (this.flaggedQuestions.has(index)) {
                btn.classList.add('flagged');
            }
        });
    }

    loadQuestion() {
        const question = this.questions[this.currentQuestionIndex];
        const isAnswered = this.userAnswers[this.currentQuestionIndex] !== undefined;
        
        this.questionNumber.textContent = `Question ${this.currentQuestionIndex + 1} of ${this.questions.length}`;
        this.questionCategory.textContent = question.category;
        this.questionText.textContent = question.question;
        this.currentPosition.textContent = `${this.currentQuestionIndex + 1} of ${this.questions.length}`;
        
        this.renderAnswers(question);
        this.updateControls();
        this.updateQuestionStatus();
        this.updatePalette();
        this.updateFlagButton();
        
        // Show explanation only in review mode after exam completion
        if (this.examCompleted && this.isReviewMode && isAnswered) {
            this.showExplanation(question);
        } else {
            this.explanationContainer.style.display = 'none';
        }
    }

    renderAnswers(question) {
        this.answersContainer.innerHTML = '';
        
        question.options.forEach((option, index) => {
            const answerDiv = document.createElement('div');
            answerDiv.className = 'answer-option';
            answerDiv.dataset.index = index;
            
            const letter = String.fromCharCode(65 + index); // A, B, C, D
            
            answerDiv.innerHTML = `
                <div class="answer-letter">${letter}</div>
                <div class="answer-text">${option}</div>
            `;
            
            answerDiv.addEventListener('click', () => this.selectAnswer(index));
            this.answersContainer.appendChild(answerDiv);
        });
        
        // Show previous selection if exists
        const userAnswer = this.userAnswers[this.currentQuestionIndex];
        if (userAnswer !== undefined) {
            const answerOptions = this.answersContainer.querySelectorAll('.answer-option');
            answerOptions[userAnswer].classList.add('selected');
            
            // If in review mode after exam completion, show correct/incorrect
            if (this.examCompleted && this.isReviewMode) {
                const correctAnswer = question.correctAnswer;
                answerOptions.forEach((option, index) => {
                    if (index === correctAnswer) {
                        option.classList.add('correct');
                    } else if (index === userAnswer && index !== correctAnswer) {
                        option.classList.add('incorrect');
                    }
                    option.classList.add('disabled');
                });
            }
        }
    }

    selectAnswer(answerIndex) {
        if (this.examCompleted) return;
        
        // Remove previous selections
        const answerOptions = this.answersContainer.querySelectorAll('.answer-option');
        answerOptions.forEach(option => option.classList.remove('selected'));
        
        // Select current answer
        answerOptions[answerIndex].classList.add('selected');
        
        // Store the answer
        this.userAnswers[this.currentQuestionIndex] = answerIndex;
        
        // Update UI
        this.updateQuestionStatus();
        this.updatePalette();
        this.updateAllStats();
        this.updateControls();
    }

    submitAnswer() {
        // In this implementation, answers are submitted immediately when selected
        // This button could be used for different behavior if needed
        this.nextQuestion();
    }

    previousQuestion() {
        if (this.currentQuestionIndex > 0) {
            this.currentQuestionIndex--;
            this.loadQuestion();
        }
    }

    nextQuestion() {
        if (this.currentQuestionIndex < this.questions.length - 1) {
            this.currentQuestionIndex++;
            this.loadQuestion();
        }
    }

    goToQuestion(index) {
        this.currentQuestionIndex = index;
        this.loadQuestion();
        
        if (this.isReviewMode) {
            this.exitReviewMode();
        }
    }

    toggleFlag() {
        const questionIndex = this.currentQuestionIndex;
        
        if (this.flaggedQuestions.has(questionIndex)) {
            this.flaggedQuestions.delete(questionIndex);
        } else {
            this.flaggedQuestions.add(questionIndex);
        }
        
        this.updateFlagButton();
        this.updatePalette();
        this.updateAllStats();
    }

    updateFlagButton() {
        const isFlagged = this.flaggedQuestions.has(this.currentQuestionIndex);
        this.flagBtn.classList.toggle('flagged', isFlagged);
        this.flagBtn.textContent = isFlagged ? '🏁 Unflag' : '🏁 Flag';
    }

    updateQuestionStatus() {
        const isAnswered = this.userAnswers[this.currentQuestionIndex] !== undefined;
        const isFlagged = this.flaggedQuestions.has(this.currentQuestionIndex);
        
        if (isAnswered) {
            this.statusIndicator.className = 'status-indicator answered';
            this.statusIndicator.textContent = '●';
            this.statusText.textContent = 'Answered';
        } else if (isFlagged) {
            this.statusIndicator.className = 'status-indicator flagged';
            this.statusIndicator.textContent = '●';
            this.statusText.textContent = 'Flagged';
        } else {
            this.statusIndicator.className = 'status-indicator unanswered';
            this.statusIndicator.textContent = '●';
            this.statusText.textContent = 'Unanswered';
        }
    }

    updateControls() {
        this.prevBtn.disabled = this.currentQuestionIndex === 0;
        
        if (this.examCompleted) {
            this.submitBtn.style.display = 'none';
            this.nextBtn.style.display = 'inline-flex';
            this.nextBtn.textContent = this.currentQuestionIndex === this.questions.length - 1 ? 'Last Question' : 'Next ▶';
        } else {
            this.submitBtn.style.display = 'none';
            this.nextBtn.style.display = 'inline-flex';
            this.nextBtn.textContent = 'Next ▶';
        }
    }

    startTimer() {
        this.updateTimerDisplay();
        if (this.timerInterval) clearInterval(this.timerInterval);
        this.timerInterval = setInterval(() => {
            this.timeRemaining -= 1000;
            if (this.timeRemaining <= 0) {
                this.timeRemaining = 0;
                this.updateTimerDisplay();
                clearInterval(this.timerInterval);
                this.submitExam();
                return;
            }
            this.updateTimerDisplay();
        }, 1000);
    }

    updateTimerDisplay() {
        // Always get the latest timer and bar elements
        this.timer = document.getElementById('timer');
        const timerBar = document.getElementById('timerBar');
        const hours = Math.floor(this.timeRemaining / (1000 * 60 * 60));
        const minutes = Math.floor((this.timeRemaining % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((this.timeRemaining % (1000 * 60)) / 1000);
        if (this.timer) {
            this.timer.textContent = `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
            // Change color as time runs low (text)
            if (this.timeRemaining < 5 * 60 * 1000) {
                this.timer.style.color = '#e74c3c';
            } else if (this.timeRemaining < 30 * 60 * 1000) {
                this.timer.style.color = '#f39c12';
            } else {
                this.timer.style.color = '#18181b';
            }
        }
        if (timerBar) {
            const percent = Math.max(0, this.timeRemaining / (3 * 60 * 60 * 1000));
            timerBar.style.width = (percent * 100) + '%';
            if (this.timeRemaining < 5 * 60 * 1000) {
                timerBar.style.background = '#e74c3c';
            } else if (this.timeRemaining < 30 * 60 * 1000) {
                timerBar.style.background = '#f39c12';
            } else {
                timerBar.style.background = '#2563eb';
            }
        }
    }

    updateAllStats() {
        const answered = this.userAnswers.filter(answer => answer !== undefined).length;
        const flagged = this.flaggedQuestions.size;
        const unanswered = this.questions.length - answered;
        
        // Update review screen stats
        if (this.answeredCount) this.answeredCount.textContent = answered;
        if (this.flaggedCount) this.flaggedCount.textContent = flagged;
        if (this.unansweredCount) this.unansweredCount.textContent = unanswered;
    }

    enterReviewMode() {
        this.isReviewMode = true;
        this.quizContainer.style.display = 'none';
        this.reviewScreen.style.display = 'flex';
        this.updateAllStats();
    }

    exitReviewMode() {
        this.isReviewMode = false;
        this.reviewScreen.style.display = 'none';
        this.quizContainer.style.display = 'flex';
    }

    showUnansweredQuestions() {
        const unanswered = this.userAnswers.findIndex(answer => answer === undefined);
        if (unanswered !== -1) {
            this.goToQuestion(unanswered);
        }
    }

    showFlaggedQuestions() {
        const flagged = Array.from(this.flaggedQuestions);
        if (flagged.length > 0) {
            this.goToQuestion(flagged[0]);
        }
    }

    showSubmitWarning() {
        const unansweredCount = this.userAnswers.filter(answer => answer === undefined).length;
        
        if (unansweredCount > 0) {
            this.unansweredWarning.style.display = 'block';
            this.unansweredCountWarning.textContent = unansweredCount;
        } else {
            this.unansweredWarning.style.display = 'none';
        }
        
        this.warningModal.style.display = 'flex';
    }

    hideSubmitWarning() {
        this.warningModal.style.display = 'none';
    }

    submitExam() {
        this.examCompleted = true;
        clearInterval(this.timerInterval);
        this.hideSubmitWarning();
        this.showResults();
    }

    showResults() {
        const answered = this.userAnswers.filter(answer => answer !== undefined).length;
        const correct = this.userAnswers.filter((answer, index) => 
            answer !== undefined && answer === this.questions[index].correctAnswer
        ).length;
        const incorrect = answered - correct;
        const percentage = answered > 0 ? Math.round((correct / answered) * 100) : 0;
        
        // Update score circle
        const scoreCircle = document.querySelector('.score-circle');
        const angle = (percentage / 100) * 360;
        scoreCircle.style.background = `conic-gradient(#27ae60 ${angle}deg, #ecf0f1 ${angle}deg)`;
        
        // Update results
        this.scorePercentage.textContent = `${percentage}%`;
        this.correctCount.textContent = correct;
        this.incorrectCount.textContent = incorrect;
        this.totalCount.textContent = this.questions.length;
        
        // Show results
        this.quizContainer.style.display = 'none';
        this.reviewScreen.style.display = 'none';
        this.resultsContainer.style.display = 'flex';
    }

    showExplanation(question) {
        this.explanationContainer.style.display = 'block';
        this.explanationText.textContent = question.explanation;
    }

    restartExam() {
        this.currentQuestionIndex = 0;
        this.userAnswers = new Array(this.questions.length).fill(undefined);
        this.flaggedQuestions.clear();
        this.timeRemaining = 3 * 60 * 60 * 1000; // Reset to 3 hours
        this.isReviewMode = false;
        this.examCompleted = false;
        
        this.quizContainer.style.display = 'flex';
        this.reviewScreen.style.display = 'none';
        this.resultsContainer.style.display = 'none';
        
        this.loadQuestion();
        this.startTimer();
        this.updateAllStats();
    }

    reviewPerformance() {
        this.isReviewMode = true;
        this.currentQuestionIndex = 0;
        this.resultsContainer.style.display = 'none';
        this.quizContainer.style.display = 'flex';
        this.loadQuestion();
    }
}

// Enhanced keyboard navigation for Examplify-style interface
document.addEventListener('keydown', (event) => {
    if (!window.examplifyQuiz) return;
    
    switch(event.key) {
        case 'ArrowLeft':
            event.preventDefault();
            if (!window.examplifyQuiz.prevBtn.disabled) {
                window.examplifyQuiz.previousQuestion();
            }
            break;
        case 'ArrowRight':
            event.preventDefault();
            window.examplifyQuiz.nextQuestion();
            break;
        case '1':
        case '2':
        case '3':
        case '4':
            event.preventDefault();
            const answerIndex = parseInt(event.key) - 1;
            if (!window.examplifyQuiz.examCompleted) {
                window.examplifyQuiz.selectAnswer(answerIndex);
            }
            break;
        case 'f':
        case 'F':
            event.preventDefault();
            window.examplifyQuiz.toggleFlag();
            break;
        case 'r':
        case 'R':
            if (event.ctrlKey) {
                event.preventDefault();
                window.examplifyQuiz.enterReviewMode();
            }
            break;
    }
});

// Initialize the Examplify-style quiz when the page loads
document.addEventListener('DOMContentLoaded', () => {
    window.examplifyQuiz = new ExamplifyQuizApp();
    window.examplifyQuiz.timerStarted = false;
    window.examplifyQuiz.startExam = window.examplifyQuiz.startExam.bind(window.examplifyQuiz);
    console.log('Examplify-style BAR Exam loaded successfully!');
    console.log('Keyboard shortcuts:');
    console.log('- Arrow keys: Navigate questions');
    console.log('- 1-4: Select answers');
    console.log('- F: Flag/unflag question');
    console.log('- Ctrl+R: Enter review mode');
});
