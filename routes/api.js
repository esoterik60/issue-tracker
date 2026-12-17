'use strict';

const crypto = require('crypto');

const projects = new Map();

function getIssues(project) {
  if (!projects.has(project)) projects.set(project, []);
  return projects.get(project);
}

function newId() {
  return crypto.randomBytes(12).toString('hex');
}

module.exports = function (app) {
  app.route('/api/issues/:project')

    .get(function (req, res) {
      const project = req.params.project;
      let issues = getIssues(project);

      for (const key of Object.keys(req.query)) {
        const value = String(req.query[key]);
        issues = issues.filter((issue) => String(issue[key]) === value);
      }

      res.json(issues);
    })

    .post(function (req, res) {
      const project = req.params.project;
      const { issue_title, issue_text, created_by, assigned_to, status_text } = req.body;

      if (!issue_title || !issue_text || !created_by) {
        return res.json({ error: 'required field(s) missing' });
      }

      const now = new Date().toISOString();
      const issue = {
        assigned_to: assigned_to || '',
        status_text: status_text || '',
        open: true,
        _id: newId(),
        issue_title,
        issue_text,
        created_by,
        created_on: now,
        updated_on: now,
      };

      getIssues(project).push(issue);
      res.json(issue);
    })

    .put(function (req, res) {
      const project = req.params.project;
      const { _id } = req.body;

      if (!_id) return res.json({ error: 'missing _id' });

      const allowed = ['issue_title', 'issue_text', 'created_by', 'assigned_to', 'status_text', 'open'];
      const updates = {};
      for (const key of allowed) {
        if (Object.prototype.hasOwnProperty.call(req.body, key)) {
          updates[key] = req.body[key];
        }
      }

      if (Object.keys(updates).length === 0) {
        return res.json({ error: 'no update field(s) sent', _id });
      }

      const issue = getIssues(project).find((item) => item._id === _id);
      if (!issue) {
        return res.json({ error: 'could not update', _id });
      }

      for (const key of Object.keys(updates)) {
        if (key === 'open') {
          issue.open = updates[key] === true || updates[key] === 'true';
        } else {
          issue[key] = updates[key];
        }
      }
      issue.updated_on = new Date().toISOString();

      res.json({ result: 'successfully updated', _id });
    })

    .delete(function (req, res) {
      const project = req.params.project;
      const { _id } = req.body;

      if (!_id) return res.json({ error: 'missing _id' });

      const issues = getIssues(project);
      const index = issues.findIndex((item) => item._id === _id);
      if (index === -1) {
        return res.json({ error: 'could not delete', _id });
      }

      issues.splice(index, 1);
      res.json({ result: 'successfully deleted', _id });
    });
};
