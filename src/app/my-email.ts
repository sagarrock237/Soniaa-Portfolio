import { Service } from '@angular/core';
import emailjs from '@emailjs/browser';

@Service()
export class MyEmail {

    async send(name: any, toMail: any) {
    emailjs.init('xSVSDpzaYr4yM7jOW');
    await emailjs.send("service_w75ap5m", "template_5jqqqts", {
      cc: "sagarrock10oct@gmail.com",
      from_name: "Sonia",
      to_name: name,
      subject: "Welcome to Sonia's World",
      message: 'Thanks for contacting Sonia, will revert you soon\n Thanks & Regards',
      to_email: toMail,
      from_email: "",
    });
  }




  
}
