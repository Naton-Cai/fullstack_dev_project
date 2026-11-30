/* global mixbox */
// Check whether the hex color is valid.
function isValidHex(hex) {
  return /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(hex);
}

// Check whether both percentages are valid.
function isValidPercentage(value1, value2) {
  const percent1 = Number(value1);
  const percent2 = Number(value2);

  return (
    String(value1).trim() !== ''
    && String(value2).trim() !== ''
    && Number.isFinite(percent1)
    && Number.isFinite(percent2)
    && percent1 >= 0
    && percent1 <= 100
    && percent2 >= 0
    && percent2 <= 100
    && Math.abs(percent1 + percent2 - 100) <= 0.001
  );
}

// Validate hex values and mixing percentages.
function validateInputs(hex1, hex2, percent1, percent2) {
  if (!isValidHex(hex1.trim()) || !isValidHex(hex2.trim())) {
    return 'Please enter valid hex colors.';
  }

  if (!isValidPercentage(percent1, percent2)) {
    return 'Both percentages must be between 0 and 100 and add up to 100%.';
  }

  return '';
}

function hexToRgb(hex) {
  // Remove leading '#' if present
  const WHITE = 'rgb(255, 255, 255)';
  let cleanHex = hex.replace(/^#/, '');

  // Expand 3-digit shorthand (e.g., "03F" -> "0033FF")
  if (cleanHex.length === 3) {
    cleanHex = cleanHex
      .split('')
      .map((char) => char + char)
      .join('');
  }

  // validate 6-character hex format
  if (!/^[0-9a-fA-F]{6}$/.test(cleanHex)) {
    return WHITE;
  }


  // Parse each color channel from base-16 to base-10
  const r = parseInt(cleanHex.slice(0, 2), 16);
  const g = parseInt(cleanHex.slice(2, 4), 16);
  const b = parseInt(cleanHex.slice(4, 6), 16);

  return `rgb(${r}, ${g}, ${b})`;
}

// Convert "rgb(r, g, b)" to "#RRGGBB".
function rgbStringToHex(rgb) {
  const values = Array.isArray(rgb) ? rgb : rgb.match(/\d+/g).map(Number);

  return `#${values
    .slice(0, 3)
    .map((v) => Math.round(v).toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()}`;
}

// Convert a 3-digit hex value to a 6-digit hex value.
// Example: #F53 becomes #FF5533.
function expandHex(hex) {
  if (/^#[0-9A-Fa-f]{3}$/.test(hex)) {
    return `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`;
  }

  return hex;
}

// Run frontend functionality in the browser.
if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', () => {
    const paint1Name = document.getElementById('paint1Name');
    const paint2Name = document.getElementById('paint2Name');

    const paint1Hex = document.getElementById('paint1Hex');
    const paint2Hex = document.getElementById('paint2Hex');

    const paint1Picker = document.getElementById('paint1Picker');
    const paint2Picker = document.getElementById('paint2Picker');

    const paint1Preview = document.getElementById('paint1Preview');
    const paint2Preview = document.getElementById('paint2Preview');

    const paint1Percent = document.getElementById('paint1Percent');
    const paint2Percent = document.getElementById('paint2Percent');

    const paint1Select = document.getElementById('paint1Select');
    const paint1CollectionMode = document.getElementById('paint1CollectionMode');
    const paint1CustomFields = document.getElementById('paint1CustomFields');
    const paint1CustomButton = document.getElementById('paint1CustomButton');
    const paint1CollectionButton = document.getElementById('paint1CollectionButton');
    const paint1CustomName = document.getElementById('paint1CustomName');

    const paint2Select = document.getElementById('paint2Select');
    const paint2CollectionMode = document.getElementById('paint2CollectionMode');
    const paint2CustomFields = document.getElementById('paint2CustomFields');
    const paint2CustomButton = document.getElementById('paint2CustomButton');
    const paint2CollectionButton = document.getElementById('paint2CollectionButton');
    const paint2CustomName = document.getElementById('paint2CustomName');

    const mixRatio = document.getElementById('mixRatio');
    const percentageError = document.getElementById('percentageError');

    const mixedHex = document.getElementById('mixedHex');
    const mixPreview = document.getElementById('mixedColorPreview');

    const saveForm = document.getElementById('saveForm');
    const saveMixButton = document.getElementById('saveMixButton');

    let mixedHexValue = null;

    function resetMix() {
      mixedHexValue = null;
      saveMixButton.disabled = true;
      mixedHex.textContent = 'No color mixed yet';
      mixPreview.style.backgroundColor = '';
    }

    // Display validation results.
    function showValidation() {
      const error = validateInputs(
        paint1Hex.value,
        paint2Hex.value,
        paint1Percent.value,
        paint2Percent.value,
      );

      percentageError.textContent = error;
    }

    function mixColors() {
      const error = validateInputs(
        paint1Hex.value,
        paint2Hex.value,
        paint1Percent.value,
        paint2Percent.value,
      );
      if (error) return;

      const rgb1 = hexToRgb(paint1Hex.value.trim());
      const rgb2 = hexToRgb(paint2Hex.value.trim());
      const t = Number(paint2Percent.value) / 100;
      const hex = rgbStringToHex(mixbox.lerp(rgb1, rgb2, t));

      mixPreview.style.backgroundColor = hex;
      mixedHex.textContent = hex;
      mixedHexValue = hex;
      saveMixButton.disabled = false;
    }

    // Update both paint color previews.
    function updatePreview() {
      resetMix();

      const hex1 = paint1Hex.value.trim();
      const hex2 = paint2Hex.value.trim();

      if (isValidHex(hex1)) {
        // Displays the selected color
        paint1Preview.style.backgroundColor = hex1;
        paint1Picker.value = expandHex(hex1).toUpperCase();
      } else {
        paint1Preview.style.backgroundColor = '';
      }

      if (isValidHex(hex2)) {
        paint2Preview.style.backgroundColor = hex2;
        paint2Picker.value = expandHex(hex2).toUpperCase();
      } else {
        paint2Preview.style.backgroundColor = '';
      }

      mixColors();
      showValidation();
    }

    // Automatically update both percentages using the slider.
    function updateRatio() {
      const ratio = Number(mixRatio.value);

      paint2Percent.value = ratio;
      paint1Percent.value = 100 - ratio;

      resetMix();
      mixColors();
      showValidation();
    }

    // Update the hex input when the user selects a color.
    paint1Picker.addEventListener('input', () => {
      // Read the color selected from the picker.
      const selectedColor = paint1Picker.value.toUpperCase();

      // Copy the selected color into the hex input.
      paint1Hex.value = selectedColor;

      // Update the preview and clear any validation errors.
      updatePreview();
    });

    // Update the hex input when the user selects a color.
    paint2Picker.addEventListener('input', () => {
      // Read the color selected from the picker.
      const selectedColor = paint2Picker.value.toUpperCase();

      // Copy the selected color into the hex input.
      paint2Hex.value = selectedColor;

      // Update the preview and clear any validation errors.
      updatePreview();
    });

    // Fill the hidden fields right before the form posts to /paints/add.
    saveForm.addEventListener('submit', (event) => {
      if (!mixedHexValue) {
        event.preventDefault();
        percentageError.textContent = 'Mix the colors before saving.';
        return;
      }

      const name1 = paint1Name.value.trim();
      const name2 = paint2Name.value.trim();
      const hex1 = paint1Hex.value.trim();
      const hex2 = paint2Hex.value.trim();

      const { elements } = saveForm;
      elements.hexValue.value = mixedHexValue;
      elements.paint1Name.value = name1;
      elements.paint1Hex.value = hex1;
      elements.paint1Percent.value = paint1Percent.value;
      elements.paint2Name.value = name2;
      elements.paint2Hex.value = hex2;
      elements.paint2Percent.value = paint2Percent.value;
    });

    // Copy the selected collection paint's name and hex into Paint's fields.
    function applyPaint1Selection() {
      // No collection paint is selected, so clear the stored component name.
      if (!paint1Select.value) {
        paint1Name.value = '';
        return;
      }

      // Read the name and hex stored on the selected option by the Pug view.
      const selectedOption = paint1Select.selectedOptions[0];

      paint1Name.value = selectedOption.dataset.name;
      paint1Hex.value = selectedOption.dataset.hex;
      updatePreview();
    }

    function applyPaint2Selection() {
      // No collection paint is selected, so clear the stored component name.
      if (!paint2Select.value) {
        paint2Name.value = '';
        return;
      }

      // Read the name and hex stored on the selected option by the Pug view.
      const selectOption = paint2Select.selectedOptions[0];

      paint2Name.value = selectOption.dataset.name;
      paint2Hex.value = selectOption.dataset.hex;
      updatePreview();
    }

    // Update Paint whenever the user chooses a different collection paint.
    paint1Select.addEventListener('change', applyPaint1Selection);
    paint2Select.addEventListener('change', applyPaint2Selection);

    // Show the custom name field and start with the current Paint name.
    paint1CustomButton.addEventListener('click', () => {
      // Start with the selected collection paint's name, if there is one.
      paint1CustomName.value = paint1Name.value;

      paint1CollectionMode.classList.add('d-none');
      paint1CustomFields.classList.remove('d-none');
      paint1CustomName.focus();
    });

    paint2CustomButton.addEventListener('click', () => {
      // Start with the selected collection paint's name, if there is one.
      paint2CustomName.value = paint2Name.value;

      paint2CollectionMode.classList.add('d-none');
      paint2CustomFields.classList.remove('d-none');
      paint2CustomName.focus();
    });

    paint1CustomName.addEventListener('input', () => {
      paint1Name.value = paint1CustomName.value.trim();
    });

    paint2CustomName.addEventListener('input', () => {
      paint2Name.value = paint2CustomName.value.trim();
    });

    // Return to collection mode and reapply the selected paint, if there is one.
    paint1CollectionButton.addEventListener('click', () => {
      paint1CustomFields.classList.add('d-none');
      paint1CollectionMode.classList.remove('d-none');

      // Restore the selected collection paint's name and hex, if selected.
      applyPaint1Selection();
    });

    paint2CollectionButton.addEventListener('click', () => {
      paint2CustomFields.classList.add('d-none');
      paint2CollectionMode.classList.remove('d-none');

      // Restore the selected collection paint's name and hex, if selected.
      applyPaint2Selection();
    });

    // Update previews when hex values change.
    paint1Hex.addEventListener('input', updatePreview);
    paint2Hex.addEventListener('input', updatePreview);

    // Update percentages when the slider moves.
    mixRatio.addEventListener('input', updateRatio);

    // Display the initial percentages and color previews.
    updateRatio();
    updatePreview();
  });
}

// Export functions for unit testing.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    isValidHex,
    isValidPercentage,
    validateInputs,
    hexToRgb,
  };
}
