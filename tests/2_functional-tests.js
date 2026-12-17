const chaiHttp = require('chai-http');
const chai = require('chai');
const assert = chai.assert;
const server = require('../server');

chai.use(chaiHttp);

// chai-http 4 does not work with a plain Express app on newer Node versions,
// so send requests to the running server over HTTP.
const baseUrl = 'http://127.0.0.1:' + (process.env.PORT || 3000);

const project = 'apitest-' + Date.now();

function createIssue(fields, done) {
  chai
    .request(baseUrl)
    .post('/api/issues/' + project)
    .send(fields)
    .end(done);
}

suite('Functional Tests', function () {
  this.timeout(5000);

  test('Create an issue with every field: POST request to /api/issues/{project}', function (done) {
    const fields = {
      issue_title: 'Full issue',
      issue_text: 'Text of the issue',
      created_by: 'Joe',
      assigned_to: 'Sam',
      status_text: 'In QA',
    };
    chai
      .request(baseUrl)
      .post('/api/issues/' + project)
      .send(fields)
      .end(function (err, res) {
        assert.equal(res.status, 200);
        assert.isString(res.body._id);
        assert.equal(res.body.issue_title, fields.issue_title);
        assert.equal(res.body.issue_text, fields.issue_text);
        assert.equal(res.body.created_by, fields.created_by);
        assert.equal(res.body.assigned_to, fields.assigned_to);
        assert.equal(res.body.status_text, fields.status_text);
        assert.isTrue(res.body.open);
        assert.property(res.body, 'created_on');
        assert.property(res.body, 'updated_on');
        done();
      });
  });

  test('Create an issue with only required fields: POST request to /api/issues/{project}', function (done) {
    const fields = {
      issue_title: 'Required only',
      issue_text: 'Required text',
      created_by: 'Ann',
    };
    chai
      .request(baseUrl)
      .post('/api/issues/' + project)
      .send(fields)
      .end(function (err, res) {
        assert.equal(res.status, 200);
        assert.isString(res.body._id);
        assert.equal(res.body.issue_title, fields.issue_title);
        assert.equal(res.body.issue_text, fields.issue_text);
        assert.equal(res.body.created_by, fields.created_by);
        assert.equal(res.body.assigned_to, '');
        assert.equal(res.body.status_text, '');
        assert.isTrue(res.body.open);
        done();
      });
  });

  test('Create an issue with missing required fields: POST request to /api/issues/{project}', function (done) {
    chai
      .request(baseUrl)
      .post('/api/issues/' + project)
      .send({ issue_title: 'Only title' })
      .end(function (err, res) {
        assert.equal(res.status, 200);
        assert.deepEqual(res.body, { error: 'required field(s) missing' });
        done();
      });
  });

  test('View issues on a project: GET request to /api/issues/{project}', function (done) {
    chai
      .request(baseUrl)
      .get('/api/issues/' + project)
      .end(function (err, res) {
        assert.equal(res.status, 200);
        assert.isArray(res.body);
        assert.isAtLeast(res.body.length, 2);
        res.body.forEach((issue) => {
          assert.property(issue, 'issue_title');
          assert.property(issue, 'issue_text');
          assert.property(issue, 'created_by');
          assert.property(issue, 'assigned_to');
          assert.property(issue, 'status_text');
          assert.property(issue, 'open');
          assert.property(issue, '_id');
        });
        done();
      });
  });

  test('View issues on a project with one filter: GET request to /api/issues/{project}', function (done) {
    chai
      .request(baseUrl)
      .get('/api/issues/' + project)
      .query({ created_by: 'Joe' })
      .end(function (err, res) {
        assert.equal(res.status, 200);
        assert.isArray(res.body);
        assert.equal(res.body.length, 1);
        assert.equal(res.body[0].created_by, 'Joe');
        done();
      });
  });

  test('View issues on a project with multiple filters: GET request to /api/issues/{project}', function (done) {
    chai
      .request(baseUrl)
      .get('/api/issues/' + project)
      .query({ created_by: 'Joe', assigned_to: 'Sam' })
      .end(function (err, res) {
        assert.equal(res.status, 200);
        assert.isArray(res.body);
        assert.equal(res.body.length, 1);
        assert.equal(res.body[0].created_by, 'Joe');
        assert.equal(res.body[0].assigned_to, 'Sam');
        done();
      });
  });

  test('Update one field on an issue: PUT request to /api/issues/{project}', function (done) {
    createIssue(
      { issue_title: 'To update', issue_text: 'Text', created_by: 'Kate' },
      function (err, res) {
        const id = res.body._id;
        chai
          .request(baseUrl)
          .put('/api/issues/' + project)
          .send({ _id: id, issue_title: 'Updated title' })
          .end(function (err, res) {
            assert.equal(res.status, 200);
            assert.deepEqual(res.body, { result: 'successfully updated', _id: id });
            done();
          });
      }
    );
  });

  test('Update multiple fields on an issue: PUT request to /api/issues/{project}', function (done) {
    createIssue(
      { issue_title: 'Multi', issue_text: 'Text', created_by: 'Kate' },
      function (err, res) {
        const id = res.body._id;
        chai
          .request(baseUrl)
          .put('/api/issues/' + project)
          .send({ _id: id, issue_text: 'New text', open: false })
          .end(function (err, res) {
            assert.equal(res.status, 200);
            assert.deepEqual(res.body, { result: 'successfully updated', _id: id });
            done();
          });
      }
    );
  });

  test('Update an issue with missing _id: PUT request to /api/issues/{project}', function (done) {
    chai
      .request(baseUrl)
      .put('/api/issues/' + project)
      .send({ issue_title: 'No id' })
      .end(function (err, res) {
        assert.equal(res.status, 200);
        assert.deepEqual(res.body, { error: 'missing _id' });
        done();
      });
  });

  test('Update an issue with no fields to update: PUT request to /api/issues/{project}', function (done) {
    createIssue(
      { issue_title: 'No fields', issue_text: 'Text', created_by: 'Kate' },
      function (err, res) {
        const id = res.body._id;
        chai
          .request(baseUrl)
          .put('/api/issues/' + project)
          .send({ _id: id })
          .end(function (err, res) {
            assert.equal(res.status, 200);
            assert.deepEqual(res.body, { error: 'no update field(s) sent', _id: id });
            done();
          });
      }
    );
  });

  test('Update an issue with an invalid _id: PUT request to /api/issues/{project}', function (done) {
    chai
      .request(baseUrl)
      .put('/api/issues/' + project)
      .send({ _id: 'invalid-id', issue_title: 'X' })
      .end(function (err, res) {
        assert.equal(res.status, 200);
        assert.deepEqual(res.body, { error: 'could not update', _id: 'invalid-id' });
        done();
      });
  });

  test('Delete an issue: DELETE request to /api/issues/{project}', function (done) {
    createIssue(
      { issue_title: 'To delete', issue_text: 'Text', created_by: 'Kate' },
      function (err, res) {
        const id = res.body._id;
        chai
          .request(baseUrl)
          .delete('/api/issues/' + project)
          .send({ _id: id })
          .end(function (err, res) {
            assert.equal(res.status, 200);
            assert.deepEqual(res.body, { result: 'successfully deleted', _id: id });
            done();
          });
      }
    );
  });

  test('Delete an issue with an invalid _id: DELETE request to /api/issues/{project}', function (done) {
    chai
      .request(baseUrl)
      .delete('/api/issues/' + project)
      .send({ _id: 'invalid-id' })
      .end(function (err, res) {
        assert.equal(res.status, 200);
        assert.deepEqual(res.body, { error: 'could not delete', _id: 'invalid-id' });
        done();
      });
  });

  test('Delete an issue with missing _id: DELETE request to /api/issues/{project}', function (done) {
    chai
      .request(baseUrl)
      .delete('/api/issues/' + project)
      .send({})
      .end(function (err, res) {
        assert.equal(res.status, 200);
        assert.deepEqual(res.body, { error: 'missing _id' });
        done();
      });
  });
});
