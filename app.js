// Sample Scenarios Data
const SAMPLE_SCENARIOS = [
  {
    name: "Classic Example (3 Processes, 3 Resources)",
    processes: 3,
    resources: 3,
    allocation: [[0, 1, 0], [2, 0, 0], [3, 0, 2]],
    maximum: [[7, 5, 3], [3, 2, 2], [9, 0, 2]],
    available: [3, 3, 2],
    description: "Classic Banker's Algorithm example with 3 processes and 3 resource types."
  },
  {
    name: "Complex System (5 Processes, 3 Resources)",
    processes: 5,
    resources: 3,
    allocation: [[0, 1, 0], [2, 0, 0], [3, 0, 2], [2, 1, 1], [0, 0, 2]],
    maximum: [[7, 5, 3], [3, 2, 2], [9, 0, 2], [2, 2, 2], [4, 3, 3]],
    available: [3, 3, 2],
    description: "More complex scenario with 5 processes competing for 3 resource types."
  },
  {
    name: "Unsafe State Example (4 Processes, 3 Resources)",
    processes: 4,
    resources: 3,
    allocation: [[0, 1, 0], [3, 0, 2], [3, 0, 1], [2, 1, 1]],
    maximum: [[7, 5, 3], [3, 2, 2], [9, 0, 2], [2, 2, 2]],
    available: [0, 0, 0],
    description: "Example of an unsafe state where no resources are available."
  }
];

const RESOURCE_LABELS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];

// Global State
let systemState = {
  numProcesses: 5,
  numResources: 3,
  allocation: [],
  maximum: [],
  available: [],
  need: [],
  initialized: false
};

let evaluationState = {
  work: [],
  finish: [],
  safeSequence: [],
  currentStep: 0,
  isAnimating: false,
  isSafe: null,
  animationSpeed: 1500
};

// Utility Functions
function log(message, type = 'info') {
  const logContainer = document.getElementById('actionLog');
  const timestamp = new Date().toLocaleTimeString();
  const entry = document.createElement('div');
  entry.className = `log-entry ${type}`;
  entry.innerHTML = `
    <div class="log-timestamp">${timestamp}</div>
    <div class="log-message">${message}</div>
  `;
  logContainer.appendChild(entry);
  logContainer.scrollTop = logContainer.scrollHeight;
}

function showToast(message, type = 'info') {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.className = `toast ${type} show`;
  setTimeout(() => {
    toast.classList.remove('show');
  }, 3000);
}

function vectorToString(vector) {
  return '[' + vector.join(', ') + ']';
}

function matrixToString(matrix) {
  return matrix.map(row => vectorToString(row)).join('\n');
}

// Matrix Operations
function createMatrix(rows, cols, defaultValue = 0) {
  return Array(rows).fill(0).map(() => Array(cols).fill(defaultValue));
}

function copyMatrix(matrix) {
  return matrix.map(row => [...row]);
}

function copyVector(vector) {
  return [...vector];
}

function vectorLessOrEqual(v1, v2) {
  return v1.every((val, i) => val <= v2[i]);
}

function vectorAdd(v1, v2) {
  return v1.map((val, i) => val + v2[i]);
}

function vectorSubtract(v1, v2) {
  return v1.map((val, i) => val - v2[i]);
}

// Initialize System
function initializeSystem() {
  const numProcesses = parseInt(document.getElementById('numProcesses').value);
  const numResources = parseInt(document.getElementById('numResources').value);

  if (numProcesses < 2 || numProcesses > 10) {
    showToast('Number of processes must be between 2 and 10', 'error');
    return;
  }

  if (numResources < 2 || numResources > 10) {
    showToast('Number of resources must be between 2 and 10', 'error');
    return;
  }

  systemState.numProcesses = numProcesses;
  systemState.numResources = numResources;
  systemState.allocation = createMatrix(numProcesses, numResources);
  systemState.maximum = createMatrix(numProcesses, numResources);
  systemState.available = Array(numResources).fill(0);
  systemState.need = createMatrix(numProcesses, numResources);
  systemState.initialized = true;

  log(`System initialized with ${numProcesses} processes and ${numResources} resources`, 'success');
  showToast('System initialized successfully', 'success');

  renderMatrixInputs();
  document.getElementById('matrixInputSection').style.display = 'block';
  document.getElementById('requestSection').style.display = 'block';
  populateProcessSelect();
}

function renderMatrixInputs() {
  renderMatrix('allocationMatrix', systemState.allocation, true, 'allocation');
  renderMatrix('maximumMatrix', systemState.maximum, true, 'maximum');
  renderVector('availableVector', systemState.available, true);
}

function renderMatrix(containerId, matrix, editable = false, dataType = '') {
  const container = document.getElementById(containerId);
  container.innerHTML = '';

  // Header row
  const headerRow = document.createElement('div');
  headerRow.className = 'matrix-row';
  headerRow.innerHTML = '<div class="matrix-cell header"></div>';
  for (let j = 0; j < systemState.numResources; j++) {
    headerRow.innerHTML += `<div class="matrix-cell header">R${RESOURCE_LABELS[j]}</div>`;
  }
  container.appendChild(headerRow);

  // Data rows
  for (let i = 0; i < systemState.numProcesses; i++) {
    const row = document.createElement('div');
    row.className = 'matrix-row';
    row.innerHTML = `<div class="matrix-cell header">P${i}</div>`;
    
    for (let j = 0; j < systemState.numResources; j++) {
      const cell = document.createElement('div');
      cell.className = 'matrix-cell';
      
      if (editable) {
        const input = document.createElement('input');
        input.type = 'number';
        input.min = '0';
        input.value = matrix[i][j];
        input.dataset.row = i;
        input.dataset.col = j;
        input.dataset.type = dataType;
        input.addEventListener('change', handleMatrixInput);
        cell.appendChild(input);
      } else {
        cell.textContent = matrix[i][j];
      }
      
      row.appendChild(cell);
    }
    
    container.appendChild(row);
  }
}

function renderVector(containerId, vector, editable = false) {
  const container = document.getElementById(containerId);
  container.innerHTML = '';

  // Header row
  const headerRow = document.createElement('div');
  headerRow.className = 'matrix-row';
  for (let j = 0; j < systemState.numResources; j++) {
    headerRow.innerHTML += `<div class="matrix-cell header">R${RESOURCE_LABELS[j]}</div>`;
  }
  container.appendChild(headerRow);

  // Data row
  const row = document.createElement('div');
  row.className = 'matrix-row';
  
  for (let j = 0; j < systemState.numResources; j++) {
    const cell = document.createElement('div');
    cell.className = 'matrix-cell';
    
    if (editable) {
      const input = document.createElement('input');
      input.type = 'number';
      input.min = '0';
      input.value = vector[j];
      input.dataset.index = j;
      input.dataset.type = 'available';
      input.addEventListener('change', handleVectorInput);
      cell.appendChild(input);
    } else {
      cell.textContent = vector[j];
    }
    
    row.appendChild(cell);
  }
  
  container.appendChild(row);
}

function handleMatrixInput(event) {
  const row = parseInt(event.target.dataset.row);
  const col = parseInt(event.target.dataset.col);
  const type = event.target.dataset.type;
  const value = parseInt(event.target.value) || 0;

  if (value < 0) {
    showToast('Values must be non-negative', 'error');
    event.target.value = 0;
    return;
  }

  if (type === 'allocation') {
    systemState.allocation[row][col] = value;
  } else if (type === 'maximum') {
    systemState.maximum[row][col] = value;
  }

  // Validate allocation <= maximum
  if (systemState.allocation[row][col] > systemState.maximum[row][col]) {
    showToast('Allocation cannot exceed Maximum', 'error');
    systemState.allocation[row][col] = systemState.maximum[row][col];
    event.target.value = systemState.maximum[row][col];
  }
}

function handleVectorInput(event) {
  const index = parseInt(event.target.dataset.index);
  const value = parseInt(event.target.value) || 0;

  if (value < 0) {
    showToast('Values must be non-negative', 'error');
    event.target.value = 0;
    return;
  }

  systemState.available[index] = value;
}

function calculateNeedMatrix() {
  if (!systemState.initialized) {
    showToast('Please initialize the system first', 'error');
    return;
  }

  for (let i = 0; i < systemState.numProcesses; i++) {
    for (let j = 0; j < systemState.numResources; j++) {
      systemState.need[i][j] = systemState.maximum[i][j] - systemState.allocation[i][j];
      if (systemState.need[i][j] < 0) {
        showToast(`Invalid data: Allocation exceeds Maximum for P${i}`, 'error');
        return;
      }
    }
  }

  log('Need Matrix calculated successfully', 'success');
  log('Need Matrix:\n' + matrixToString(systemState.need), 'info');
  showToast('Need Matrix calculated', 'success');
  displaySystemState();
}

function displaySystemState() {
  const stateContainer = document.getElementById('stateDisplay');
  stateContainer.innerHTML = '';

  // Allocation
  const allocDiv = document.createElement('div');
  allocDiv.className = 'state-matrix';
  allocDiv.innerHTML = '<h4>Allocation</h4>';
  const allocTable = document.createElement('div');
  allocTable.id = 'allocDisplay';
  allocDiv.appendChild(allocTable);
  stateContainer.appendChild(allocDiv);
  renderMatrix('allocDisplay', systemState.allocation, false);

  // Maximum
  const maxDiv = document.createElement('div');
  maxDiv.className = 'state-matrix';
  maxDiv.innerHTML = '<h4>Maximum</h4>';
  const maxTable = document.createElement('div');
  maxTable.id = 'maxDisplay';
  maxDiv.appendChild(maxTable);
  stateContainer.appendChild(maxDiv);
  renderMatrix('maxDisplay', systemState.maximum, false);

  // Need
  const needDiv = document.createElement('div');
  needDiv.className = 'state-matrix';
  needDiv.innerHTML = '<h4>Need</h4>';
  const needTable = document.createElement('div');
  needTable.id = 'needDisplay';
  needDiv.appendChild(needTable);
  stateContainer.appendChild(needDiv);
  renderMatrix('needDisplay', systemState.need, false);

  // Available
  const availDiv = document.createElement('div');
  availDiv.className = 'state-matrix';
  availDiv.innerHTML = '<h4>Available</h4>';
  const availTable = document.createElement('div');
  availTable.id = 'availDisplay';
  availDiv.appendChild(availTable);
  stateContainer.appendChild(availDiv);
  renderVector('availDisplay', systemState.available, false);

  document.getElementById('stateSection').style.display = 'block';
}

// Safety Algorithm
function checkSafety() {
  if (!systemState.initialized) {
    showToast('Please initialize the system first', 'error');
    return;
  }

  // Calculate need if not done
  if (systemState.need.every(row => row.every(val => val === 0))) {
    calculateNeedMatrix();
  }

  log('=== Running Safety Algorithm ===', 'info');
  log(`Available: ${vectorToString(systemState.available)}`, 'info');

  const result = safetyAlgorithm(
    systemState.allocation,
    systemState.need,
    systemState.available
  );

  if (result.safe) {
    log('=== SYSTEM IS SAFE ===', 'success');
    log(`Safe Sequence: ${result.sequence.map(i => 'P' + i).join(' → ')}`, 'success');
    showToast('System is in a SAFE state', 'success');
  } else {
    log('=== SYSTEM IS UNSAFE ===', 'error');
    log('Deadlock may occur!', 'error');
    showToast('System is in an UNSAFE state', 'error');
  }

  return result;
}

function safetyAlgorithm(allocation, need, available) {
  const n = allocation.length;
  const work = copyVector(available);
  const finish = Array(n).fill(false);
  const sequence = [];

  log('Step 1: Initialize Work = Available, Finish[i] = false', 'info');
  log(`Work: ${vectorToString(work)}`, 'info');

  let count = 0;
  while (count < n) {
    let found = false;

    for (let i = 0; i < n; i++) {
      if (!finish[i] && vectorLessOrEqual(need[i], work)) {
        log(`Process P${i} can execute (Need${i} ≤ Work)`, 'info');
        log(`  Need${i}: ${vectorToString(need[i])}, Work: ${vectorToString(work)}`, 'info');
        
        // Execute process
        const newWork = vectorAdd(work, allocation[i]);
        log(`  Execute P${i}: Work = Work + Allocation${i}`, 'info');
        log(`  New Work: ${vectorToString(newWork)}`, 'info');
        
        work.splice(0, work.length, ...newWork);
        finish[i] = true;
        sequence.push(i);
        found = true;
        count++;
        break;
      }
    }

    if (!found) {
      log('No process can execute with current resources', 'error');
      return { safe: false, sequence, work, finish };
    }
  }

  return { safe: true, sequence, work, finish };
}

// Resource Request
function populateProcessSelect() {
  const select = document.getElementById('processSelect');
  select.innerHTML = '';
  
  for (let i = 0; i < systemState.numProcesses; i++) {
    const option = document.createElement('option');
    option.value = i;
    option.textContent = `P${i}`;
    select.appendChild(option);
  }

  renderRequestInputs();
  select.addEventListener('change', renderRequestInputs);
}

function renderRequestInputs() {
  const container = document.getElementById('requestInputs');
  container.innerHTML = '';

  for (let j = 0; j < systemState.numResources; j++) {
    const group = document.createElement('div');
    group.className = 'form-group';
    group.innerHTML = `
      <label for="request${j}">R${RESOURCE_LABELS[j]}:</label>
      <input type="number" id="request${j}" class="form-control" min="0" value="0">
    `;
    container.appendChild(group);
  }
}

function submitResourceRequest() {
  if (!systemState.initialized) {
    showToast('Please initialize the system first', 'error');
    return;
  }

  const processId = parseInt(document.getElementById('processSelect').value);
  const request = [];
  
  for (let j = 0; j < systemState.numResources; j++) {
    const value = parseInt(document.getElementById(`request${j}`).value) || 0;
    request.push(value);
  }

  log(`=== Resource Request from P${processId} ===`, 'info');
  log(`Request: ${vectorToString(request)}`, 'info');

  // Validate request <= need
  if (!vectorLessOrEqual(request, systemState.need[processId])) {
    log('ERROR: Request exceeds Need', 'error');
    showToast('Request exceeds process need', 'error');
    return;
  }

  // Check if request <= available
  if (!vectorLessOrEqual(request, systemState.available)) {
    log('Request cannot be granted: Insufficient resources', 'warning');
    showToast('Insufficient resources available', 'warning');
    return;
  }

  // Save current state
  const oldAllocation = copyMatrix(systemState.allocation);
  const oldAvailable = copyVector(systemState.available);
  const oldNeed = copyMatrix(systemState.need);

  // Simulate allocation
  systemState.available = vectorSubtract(systemState.available, request);
  systemState.allocation[processId] = vectorAdd(systemState.allocation[processId], request);
  systemState.need[processId] = vectorSubtract(systemState.need[processId], request);

  log('Simulating allocation...', 'info');
  log(`New Available: ${vectorToString(systemState.available)}`, 'info');
  log(`New Allocation${processId}: ${vectorToString(systemState.allocation[processId])}`, 'info');

  // Check safety
  const result = safetyAlgorithm(
    systemState.allocation,
    systemState.need,
    systemState.available
  );

  if (result.safe) {
    log('Request GRANTED - System remains in safe state', 'success');
    log(`Safe Sequence: ${result.sequence.map(i => 'P' + i).join(' → ')}`, 'success');
    showToast('Request granted successfully', 'success');
    displaySystemState();
    renderMatrixInputs();
  } else {
    log('Request DENIED - Would lead to unsafe state', 'error');
    log('Rolling back allocation...', 'warning');
    
    // Rollback
    systemState.allocation = oldAllocation;
    systemState.available = oldAvailable;
    systemState.need = oldNeed;
    
    showToast('Request denied - unsafe state', 'error');
  }
}

// Load Sample Scenario
function loadSampleScenario() {
  const select = document.getElementById('sampleScenario');
  const index = parseInt(select.value);
  
  if (isNaN(index)) return;

  const scenario = SAMPLE_SCENARIOS[index];
  
  document.getElementById('numProcesses').value = scenario.processes;
  document.getElementById('numResources').value = scenario.resources;
  
  initializeSystem();
  
  systemState.allocation = copyMatrix(scenario.allocation);
  systemState.maximum = copyMatrix(scenario.maximum);
  systemState.available = copyVector(scenario.available);
  
  renderMatrixInputs();
  calculateNeedMatrix();
  
  log(`Loaded scenario: ${scenario.name}`, 'success');
  log(scenario.description, 'info');
  showToast('Scenario loaded successfully', 'success');
}

// Evaluation Cycle Animation
function startEvaluationAnimation() {
  if (!systemState.initialized) {
    showToast('Please initialize the system first', 'error');
    return;
  }

  if (systemState.need.every(row => row.every(val => val === 0))) {
    calculateNeedMatrix();
  }

  resetEvaluation();
  evaluationState.isAnimating = true;
  document.getElementById('startAnimationBtn').style.display = 'none';
  document.getElementById('pauseBtn').style.display = 'inline-flex';
  
  runEvaluationStep();
}

function resetEvaluation() {
  evaluationState.work = copyVector(systemState.available);
  evaluationState.finish = Array(systemState.numProcesses).fill(false);
  evaluationState.safeSequence = [];
  evaluationState.currentStep = 0;
  evaluationState.isSafe = null;
  
  updateEvaluationDisplay();
  renderProcessCards();
  document.getElementById('resultSection').style.display = 'none';
}

function runEvaluationStep() {
  if (!evaluationState.isAnimating) return;

  const n = systemState.numProcesses;
  let found = false;

  for (let i = 0; i < n; i++) {
    if (!evaluationState.finish[i] && vectorLessOrEqual(systemState.need[i], evaluationState.work)) {
      // Found a process that can execute
      highlightProcess(i, 'active');
      
      setTimeout(() => {
        evaluationState.work = vectorAdd(evaluationState.work, systemState.allocation[i]);
        evaluationState.finish[i] = true;
        evaluationState.safeSequence.push(i);
        evaluationState.currentStep++;
        
        updateEvaluationDisplay();
        highlightProcess(i, 'completed');
        
        if (evaluationState.safeSequence.length < n) {
          setTimeout(() => runEvaluationStep(), evaluationState.animationSpeed);
        } else {
          evaluationState.isSafe = true;
          showEvaluationResult();
        }
      }, evaluationState.animationSpeed);
      
      found = true;
      break;
    }
  }

  if (!found && evaluationState.safeSequence.length < n) {
    evaluationState.isSafe = false;
    showEvaluationResult();
  }
}

function stepForward() {
  if (!systemState.initialized) {
    showToast('Please initialize the system first', 'error');
    return;
  }

  if (evaluationState.currentStep === 0) {
    resetEvaluation();
  }

  const n = systemState.numProcesses;
  let found = false;

  for (let i = 0; i < n; i++) {
    if (!evaluationState.finish[i] && vectorLessOrEqual(systemState.need[i], evaluationState.work)) {
      evaluationState.work = vectorAdd(evaluationState.work, systemState.allocation[i]);
      evaluationState.finish[i] = true;
      evaluationState.safeSequence.push(i);
      evaluationState.currentStep++;
      
      updateEvaluationDisplay();
      renderProcessCards();
      
      found = true;
      break;
    }
  }

  if (!found && evaluationState.safeSequence.length < n) {
    evaluationState.isSafe = false;
    showEvaluationResult();
  } else if (evaluationState.safeSequence.length >= n) {
    evaluationState.isSafe = true;
    showEvaluationResult();
  }
}

function pauseAnimation() {
  evaluationState.isAnimating = false;
  document.getElementById('pauseBtn').style.display = 'none';
  document.getElementById('startAnimationBtn').style.display = 'inline-flex';
}

function updateEvaluationDisplay() {
  document.getElementById('currentStep').textContent = `Step ${evaluationState.currentStep}`;
  document.getElementById('workVector').textContent = vectorToString(evaluationState.work);
  document.getElementById('safeSequence').textContent = 
    evaluationState.safeSequence.length > 0 
      ? evaluationState.safeSequence.map(i => 'P' + i).join(' → ')
      : '-';
}

function renderProcessCards() {
  const container = document.getElementById('processCards');
  container.innerHTML = '';

  for (let i = 0; i < systemState.numProcesses; i++) {
    const card = document.createElement('div');
    card.className = 'process-card';
    card.id = `process-card-${i}`;
    
    if (evaluationState.finish[i]) {
      card.classList.add('completed');
    } else if (vectorLessOrEqual(systemState.need[i], evaluationState.work)) {
      card.classList.add('can-execute');
    } else {
      card.classList.add('waiting');
    }

    const status = evaluationState.finish[i] 
      ? 'completed'
      : vectorLessOrEqual(systemState.need[i], evaluationState.work)
        ? 'can-execute'
        : 'must-wait';

    const statusText = evaluationState.finish[i]
      ? 'Completed'
      : vectorLessOrEqual(systemState.need[i], evaluationState.work)
        ? 'Can Execute'
        : 'Must Wait';

    card.innerHTML = `
      <div class="process-card-header">Process P${i}</div>
      <div class="process-card-row">
        <span class="label">Need:</span>
        <span class="value">${vectorToString(systemState.need[i])}</span>
      </div>
      <div class="process-card-row">
        <span class="label">Allocation:</span>
        <span class="value">${vectorToString(systemState.allocation[i])}</span>
      </div>
      <div class="process-card-row">
        <span class="label">Work:</span>
        <span class="value">${vectorToString(evaluationState.work)}</span>
      </div>
      <div class="process-card-row">
        <span class="label">Need ≤ Work?</span>
        <span class="value">${vectorLessOrEqual(systemState.need[i], evaluationState.work) ? 'Yes' : 'No'}</span>
      </div>
      <div class="process-card-status ${status}">${statusText}</div>
    `;

    container.appendChild(card);
  }
}

function highlightProcess(index, state) {
  const card = document.getElementById(`process-card-${index}`);
  if (card) {
    card.className = `process-card ${state}`;
  }
  renderProcessCards();
}

function showEvaluationResult() {
  evaluationState.isAnimating = false;
  document.getElementById('pauseBtn').style.display = 'none';
  document.getElementById('startAnimationBtn').style.display = 'inline-flex';
  
  const resultSection = document.getElementById('resultSection');
  const resultDisplay = document.getElementById('resultDisplay');
  
  if (evaluationState.isSafe) {
    resultDisplay.innerHTML = `
      <div class="result-status safe">✓ SAFE STATE</div>
      <div class="result-sequence">
        Safe Sequence: ${evaluationState.safeSequence.map(i => 'P' + i).join(' → ')}
      </div>
      <div class="result-explanation">
        <strong>Explanation:</strong> All processes can complete execution in the order shown above.
        The system can allocate resources to each process in sequence, and each process will
        release its resources after completion, allowing other processes to proceed.
      </div>
    `;
  } else {
    const incomplete = [];
    for (let i = 0; i < systemState.numProcesses; i++) {
      if (!evaluationState.finish[i]) {
        incomplete.push('P' + i);
      }
    }
    
    resultDisplay.innerHTML = `
      <div class="result-status unsafe">✗ UNSAFE STATE</div>
      <div class="result-sequence">
        Partial Sequence: ${evaluationState.safeSequence.length > 0 
          ? evaluationState.safeSequence.map(i => 'P' + i).join(' → ')
          : 'None'}
      </div>
      <div class="result-explanation">
        <strong>Explanation:</strong> The system cannot find a safe sequence to complete all processes.
        Processes ${incomplete.join(', ')} cannot proceed with available resources.
        This state may lead to deadlock.
      </div>
    `;
  }
  
  resultSection.style.display = 'block';
}

// Event Listeners
document.addEventListener('DOMContentLoaded', () => {
  // Tab navigation
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const tabId = btn.dataset.tab;
      
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
      
      btn.classList.add('active');
      document.getElementById(tabId).classList.add('active');

      if (tabId === 'evaluation') {
        resetEvaluation();
      }
    });
  });

  // System configuration
  document.getElementById('sampleScenario').addEventListener('change', loadSampleScenario);
  document.getElementById('initializeBtn').addEventListener('click', initializeSystem);
  document.getElementById('calculateNeedBtn').addEventListener('click', calculateNeedMatrix);
  document.getElementById('checkSafetyBtn').addEventListener('click', checkSafety);
  document.getElementById('resetBtn').addEventListener('click', () => {
    systemState.initialized = false;
    document.getElementById('matrixInputSection').style.display = 'none';
    document.getElementById('stateSection').style.display = 'none';
    document.getElementById('requestSection').style.display = 'none';
    document.getElementById('actionLog').innerHTML = '';
    log('System reset', 'info');
    showToast('System reset successfully', 'info');
  });

  // Resource requests
  document.getElementById('submitRequestBtn').addEventListener('click', submitResourceRequest);

  // Action log
  document.getElementById('clearLogBtn').addEventListener('click', () => {
    document.getElementById('actionLog').innerHTML = '';
  });
  
  document.getElementById('exportLogBtn').addEventListener('click', () => {
    const logContent = document.getElementById('actionLog').innerText;
    const blob = new Blob([logContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'banker-algorithm-log.txt';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Log exported successfully', 'success');
  });

  // Evaluation controls
  document.getElementById('startAnimationBtn').addEventListener('click', startEvaluationAnimation);
  document.getElementById('stepForwardBtn').addEventListener('click', stepForward);
  document.getElementById('pauseBtn').addEventListener('click', pauseAnimation);
  document.getElementById('resetAnimationBtn').addEventListener('click', resetEvaluation);
  
  document.getElementById('speedSlider').addEventListener('input', (e) => {
    evaluationState.animationSpeed = parseInt(e.target.value);
    document.getElementById('speedValue').textContent = (evaluationState.animationSpeed / 1000).toFixed(1) + 's';
  });

  // Help modal
  const helpModal = document.getElementById('helpModal');
  document.getElementById('helpBtn').addEventListener('click', () => {
    helpModal.classList.add('active');
  });
  
  document.querySelectorAll('.modal-close').forEach(btn => {
    btn.addEventListener('click', () => {
      helpModal.classList.remove('active');
    });
  });
  
  helpModal.addEventListener('click', (e) => {
    if (e.target === helpModal) {
      helpModal.classList.remove('active');
    }
  });

  // Initial log
  log('Banker\'s Algorithm Simulator initialized', 'success');
  log('Load a sample scenario or configure the system manually to begin', 'info');
});