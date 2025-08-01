// Handles uploading questions from a text file and saving to question.js
// This script will be included in exam.html

document.addEventListener('DOMContentLoaded', function() {
  const uploadInput = document.getElementById('uploadQuestionsInput');
  if (!uploadInput) return;
  uploadInput.addEventListener('change', function(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
      try {
        // Assume each line is a question
        const lines = e.target.result.split(/\r?\n/).filter(Boolean);
        const questionsArr = lines.map(q => ({ question: q }));
        // Shuffle and select a random subset (e.g., 20 questions or all if less)
        const numToSelect = Math.min(20, questionsArr.length);
        const shuffled = questionsArr.sort(() => Math.random() - 0.5);
        const selected = shuffled.slice(0, numToSelect);
        localStorage.setItem('questions', JSON.stringify(selected));
        alert(`Randomly selected ${selected.length} questions uploaded! Reload the page to use them.`);
      } catch (err) {
        alert('Failed to parse questions.');
      }
    };
    reader.readAsText(file);
  });
});
