-- Contact messages now arrive only through the server, which checks the CAPTCHA
REVOKE INSERT ON public.contact_messages FROM anon, authenticated;
