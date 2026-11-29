import {test,expect} from '@playwright/test';
test('login has no signup and missing provider setup fails closed',async({page})=>{
 await page.goto('/login');
 await expect(page.getByRole('heading',{name:'Welcome back'})).toBeVisible();
 await expect(page.getByRole('link',{name:/sign up|register/i})).toHaveCount(0);
 await expect(page.getByRole('button',{name:'Continue with Microsoft'})).toHaveCount(0);
 await page.getByLabel('Email',{exact:true}).fill('demo@bridgewayconnections.ca');
 await page.getByLabel('Password',{exact:true}).fill('test-password-not-real');
 await page.getByRole('button',{name:'Sign in',exact:true}).click();
 await expect(page.getByRole('alert').filter({hasText:'We could not complete sign-in'})).toContainText('We could not complete sign-in');
 await page.getByRole('button',{name:'Continue with Google'}).click();
 await expect(page.getByRole('alert').filter({hasText:'We could not complete sign-in'})).toContainText('We could not complete sign-in');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
});
test('protected pages and spoofed role parameters do not grant access',async({page})=>{
 for(const route of ['/','/workspace?role=superadmin','/admin/users?role=superadmin']){
  await page.goto(route);await expect(page).toHaveURL(/\/login\?error=access/);
 }
});
test('callback cannot grant access without configuration or an OAuth exchange',async({request})=>{
 const response=await request.get('/auth/callback?code=fake&next=https://evil.example');
 expect(response.status()).toBe(503);
});

test('login omits setup and access instructions',async({page})=>{
 await page.goto('/login?error=setup');
 await expect(page.getByRole('alert')).toHaveCount(0);
 await expect(page.getByText('Use your approved account and password.',{exact:true})).toHaveCount(0);
 await expect(page.getByRole('link',{name:'Set or reset password'})).toHaveCount(0);
 await expect(page.getByText('Need access? Ask your super administrator to set up your account.',{exact:true})).toHaveCount(0);
 await expect(page.getByRole('button',{name:'Continue with Google'})).toBeVisible();
});
