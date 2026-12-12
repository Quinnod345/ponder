// rev d90ce502
import { cToF, isPhysical } from '../src/convert.js';

const form = document.getElementById('thermo');
form.addEventListener('submit', (event) => {
  event.preventDefault();
  const c = Number(form.elements.celsius.value);
  document.getElementById('result').textContent = isPhysical(c) ? `${cToF(c).toFixed(1)} °F` : 'Below absolute zero';
});
// rev e8bbed60
