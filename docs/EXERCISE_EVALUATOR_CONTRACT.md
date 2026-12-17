# Isolated Exercise Evaluator Contract

## Security boundary

The Express backend stores submitted code and assessment results. It does not execute student HTML, CSS, or JavaScript. The frontend's live preview must use a sand boxed iframe. Any authoritative server-side evaluation must run in a separate disposable sandbox/worker with strict CPU, memory, process, time, filesystem, and network restrictions.

## Required workflow

1. Student submits code to `POST /api/exercises/:exerciseId/submissions`.
2. The API stores the submission with status `submitted` and returns `submission_id`.
3. An independently deployed worker polls `GET /api/exercises/internal/submissions/next` with the `X-Evaluator-Secret` header. The API atomically changes one pending submission from `submitted` to `evaluating` and returns that submission plus its actual test definitions. Concurrent workers use MySQL `FOR UPDATE SKIP LOCKED` so they do not claim the same submission. An empty queue returns `{ "submission": null }`.
4. The worker runs tests only inside an isolated environment. Do not expose hidden test definitions or expected outputs to the browser.
5. The worker posts one result for every test case to `POST /api/exercises/internal/submissions/:submissionId/evaluation` with the `X-Evaluator-Secret` header.
6. The API verifies the secret, test-case membership, unique test-case IDs, result types, and that the submission has not already been evaluated. It calculates and stores the score in `submission_test_results` and updates `exercise_submissions`.

## Callback request

```http
POST /api/exercises/internal/submissions/123/evaluation
Content-Type: application/json
X-Evaluator-Secret: <server-only-shared-secret>
```

```json
{
  "feedback": "All required checks completed.",
  "results": [
    {
      "test_case_id": 10,
      "passed": true,
      "actual_output": "Expected DOM structure found.",
      "feedback": "Passed"
    },
    {
      "test_case_id": 11,
      "passed": false,
      "actual_output": "Required selector was not found.",
      "feedback": "Check the CSS selector."
    }
  ]
}
```

The example IDs are illustrative only; the worker must use the actual IDs configured for that exercise. The callback requires exactly one result for every test case. It rejects duplicate, unknown, non-boolean, or incomplete results.

## Configure the callback secret

Generate a high-entropy secret on the backend host:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Set the result as `EVALUATOR_SHARED_SECRET` in the backend `.env` and as a protected server-side secret in the evaluator deployment. Never put this value in Vite `VITE_*` variables or frontend code. If the secret is empty, the callback returns HTTP 503.

## Not bundled

The worker implementation and container runtime are intentionally not included in this backend package. The PDF requires sand boxed browser execution, and the Master Prompt explicitly forbids executing untrusted code in the Express process. The queue and callback are the integration contract, not a claim that an isolated evaluator has already been deployed. If a worker crashes after claiming a row, an administrator must verify the worker has stopped and manually requeue that row by changing its status from `evaluating` back to `submitted` in a controlled maintenance operation.
