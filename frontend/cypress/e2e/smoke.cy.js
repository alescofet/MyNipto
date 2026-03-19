describe('Smoke: Login and Rewards', () => {
  const api = 'http://localhost:3000/api';
  const email = 'test@example.com';
  const password = 'password123';

  it('logs in via API and navigates to rewards', () => {
    cy.request('POST', `${api}/auth/login`, { email, password }).then((resp) => {
      expect(resp.status).to.eq(200);
      expect(resp.body.success).to.eq(true);
      const token = resp.body.token;
      const user = resp.body.data.user;

      // Set session in localStorage to satisfy Angular app
      window.localStorage.setItem('mynipto_token', token);
      window.localStorage.setItem('mynipto_user', JSON.stringify(user));
    });

    cy.visit('/rewards');
    cy.contains('Recompensas del Hogar');
    cy.get('table.rewards-table').should('exist');
  });
});

