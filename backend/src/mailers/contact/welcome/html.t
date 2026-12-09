<html>
  <body style="font-family: Arial, sans-serif; line-height: 1.5;">
    <h2>New contact message</h2>
    <p><strong>Name:</strong> {{name | escape}}</p>
    <p><strong>Email:</strong> {{email | escape}}</p>
    <p><strong>Message:</strong></p>
    <p style="white-space: pre-wrap;">{{message | escape}}</p>
    <hr />
    <p style="color:#666; font-size:12px;">Sent from {{domain}}</p>
  </body>
</html>