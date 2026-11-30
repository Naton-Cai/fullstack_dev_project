const { body, validationResult } = require('express-validator');
const { isObjectIdOrHexString } = require('mongoose');
const Paint = require('../models/paint');

const HEX_REGEX = /^#([0-9A-Fa-f]{6}|[0-9A-Fa-f]{3})$/;

// Utility function to escape regex special characters
const escapeRegex = (str) => {
  if (typeof str !== 'string') return '';
  // Escape characters: . * + ? ^ $ { } ( ) | [ ] \
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

// displays all paints
exports.paint_list = async (req, res) => {
  const searchQuery = typeof req.query.search === 'string' ? (req.query.search ?? '').trim() : '';
  const filter = {};

  const safePattern = escapeRegex(searchQuery);

  if (searchQuery !== '') {
    filter.name = {
      $regex: safePattern,
      $options: 'i',
    };
  }

  const allPaints = await Paint.find(filter).sort({ name: 1 }).exec();

  res.render('collection', {
    title: 'Paint Collection',
    paint_list: allPaints,
    search: searchQuery,
  });
};

// display paint detail
exports.paint_detail = async (req, res, next) => {
  if (isObjectIdOrHexString(req.params.id) === false) {
    res.status(400).send('Invalid paint ID');
    return;
  }

  const paintId = req.params.id;

  try {
    const paint = await Paint.findById(paintId).exec();

    if (paint === null) {
      res.status(404).send('Paint not found.');
      return;
    }

    res.render('paint_detail', {
      title: 'Paint Detail',
      paint,
    });
  } catch (err) {
    next(err);
  }
};

// display mixer page from on GET
exports.paint_mixer = async (req, res) => {
  const paints = await Paint.find().sort({ name: 1 }).exec();
  res.render('mixer', { title: 'Paint Mixer', paints });
};

// display Paint create form on GET.
exports.paint_create_get = (req, res) => {
  res.render('paint_form', { title: 'Create Paint' });
};

// handle Paint create on POST.
exports.paint_create_post = [
  body('name')
    .trim()
    .isLength({ min: 1 })
    .withMessage('Name must be specified.')
    .escape(),
  body('hexValue')
    .trim()
    .matches(HEX_REGEX)
    .withMessage('Hex value must look like #RGB or #RRGGBB.'),
  body('description').trim().escape(),

  // Recipe fields are optional. Empty form inputs are treated as "not provided".
  body('paint1Name')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ min: 1 })
    .escape(),
  body('paint1Hex')
    .optional({ values: 'falsy' })
    .trim()
    .matches(HEX_REGEX)
    .withMessage('Paint 1 hex must look like #RGB or #RRGGBB.'),
  body('paint1Percent')
    .optional({ values: 'falsy' })
    .isFloat({ min: 0, max: 100 })
    .withMessage('Paint 1 percent must be a number from 0 to 100.')
    .toFloat(),
  body('paint2Name')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ min: 1 })
    .escape(),
  body('paint2Hex')
    .optional({ values: 'falsy' })
    .trim()
    .matches(HEX_REGEX)
    .withMessage('Paint 2 hex must look like #RGB or #RRGGBB.'),
  body('paint2Percent')
    .optional({ values: 'falsy' })
    .isFloat({ min: 0, max: 100 })
    .withMessage('Paint 2 percent must be a number from 0 to 100.')
    .toFloat()
    // for the schema rule, if both percentages are given, they must sum to 100.
    .custom((value, { req }) => {
      const p1 = req.body.paint1Percent; // already converted by toFloat() above
      if (
        typeof p1 === 'number'
        && !Number.isNaN(p1)
        && Math.abs(p1 + value - 100) > 0.001
      ) {
        throw new Error('Paint 1 and Paint 2 percentages must add up to 100.');
      }
      return true;
    }),

  // process request after validation and sanitization.
  async (req, res) => {
    // extract the validation errors from a request.
    const errors = validationResult(req);

    const {
      name,
      hexValue,
      description,
      paint1Name,
      paint1Hex,
      paint1Percent,
      paint2Name,
      paint2Hex,
      paint2Percent,
    } = req.body;

    // only include recipe fields the user actually filled in.
    const recipe = Object.fromEntries(
      Object.entries({
        paint1Name,
        paint1Hex,
        paint1Percent,
        paint2Name,
        paint2Hex,
        paint2Percent,
      }).filter(([, v]) => v !== '' && v != null),
    );

    // create Paint object with escaped and trimmed data
    const paint = new Paint({
      name,
      hexValue,
      description,
      recipe,
    });

    if (!errors.isEmpty()) {
      // there are errors. Render form again with sanitized values/error messages.
      res.render('paint_form', {
        title: 'Create Paint',
        paint,
        errors: errors.array(),
      });
      return;
    }

    // data from form is valid. Save and redirect to the new paint record.
    try {
      await paint.save();
      // redirect the main index
      res.redirect('/paints');
    } catch (err) {
      // Safety net: the schema's own validation failed.
      if (err.name === 'ValidationError') {
        res.render('paint_form', {
          title: 'Create Paint',
          paint,
          errors: Object.values(err.errors).map((e) => ({ msg: e.message })),
        });
        return;
      }
      throw err;
    }
  },
];

// Display Paint delete form on GET.
exports.paint_delete_get = async (req, res) => {
  if (isObjectIdOrHexString(req.params.id) === false) {
    res.status(400).send('Invalid paint ID');
    return;
  }

  // Get details of paints
  const paint = await Paint.findById(req.params.id).exec();

  if (paint === null) {
    // no results, redirect to the main collection page.
    res.redirect('/paints');
    return;
  }

  res.render('paint_delete', {
    title: 'Delete Paint Color',
    paint,
  });
};

// Handle Paint delete on POST.
exports.paint_delete_post = async (req, res) => {
  if (isObjectIdOrHexString(req.params.id) === false) {
    res.status(400).send('Invalid paint ID');
    return;
  }

  // Get details of paints
  const paint = await Paint.findById(req.params.id).exec();

  if (paint === null) {
    // no results, redirect to the main collection page.
    res.redirect('/paints');
    return;
  }

  // Delete object and redirect to the collection.
  await Paint.findByIdAndDelete(req.params.id);
  res.redirect('/paints');
};
