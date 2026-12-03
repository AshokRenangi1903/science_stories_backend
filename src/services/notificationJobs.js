import cron from "node-cron";
import { prisma } from "../config/db.js";
import {
  sendNotificationToAllStudents,
  sendNotificationToUser,
} from "./notificationService.js";

const TIME_ZONE = "Asia/Kolkata";
const INACTIVE_DAYS = 7;

// Different messages can be rotated for the two daily notifications.
const MORNING_MESSAGES = [
  {
    title: "Good Morning! ☀️",
    body: "“Imagination is more important than knowledge.” — Albert Einstein",
  },
  {
    title: "Start Your Day with Curiosity! 🚀",
    body: "“We must have perseverance and above all confidence in ourselves. We must believe that we are gifted for something.” — Marie Curie",
  },
  {
    title: "Your Daily Dose of Science! 🔬",
    body: "“Dream, dream, dream. Dreams transform into thoughts and thoughts result in action.” — A.P.J. Abdul Kalam",
  },
  {
    title: "Rise and Discover! 🌅",
    body: "“If I have seen further it is by standing on the shoulders of Giants.” — Isaac Newton",
  },
  {
    title: "Today's Spark of Inspiration! ⚡",
    body: "“Ask the right questions, and nature will open the doors to her secrets.” — C.V. Raman",
  },
  {
    title: "Wake Up and Wonder! 🌍",
    body: "“The first principle is that you must not fool yourself — and you are the easiest person to fool.” — Richard Feynman",
  },
  {
    title: "Fuel Your Mind! 🧠",
    body: "“Remember to look up at the stars and not down at your feet.” — Stephen Hawking",
  },
  {
    title: "A Scientist's Word for Your Morning! 📖",
    body: "“Genius is one per cent inspiration, ninety-nine per cent perspiration.” — Thomas Edison",
  },
  {
    title: "Good Morning! ☀️",
    body: "“In the fields of observation, chance favours only the prepared mind.” — Louis Pasteur",
  },
  {
    title: "Start Your Day with Curiosity! 🚀",
    body: "“The path from dreams to success does exist. May you have the vision to find it, the courage to get on to it, and the perseverance to follow it.” — Kalpana Chawla",
  },
  {
    title: "Your Daily Dose of Science! 🔬",
    body: "“The important thing is not to stop questioning. Curiosity has its own reason for existing.” — Albert Einstein",
  },
  {
    title: "Rise and Discover! 🌅",
    body: "“All truths are easy to understand once they are discovered; the point is to discover them.” — Galileo Galilei",
  },
  {
    title: "Today's Spark of Inspiration! ⚡",
    body: "“If you want to shine like a sun, first burn like a sun.” — A.P.J. Abdul Kalam",
  },
  {
    title: "Wake Up and Wonder! 🌍",
    body: "“Science is a way of thinking much more than it is a body of knowledge.” — Carl Sagan",
  },
  {
    title: "Fuel Your Mind! 🧠",
    body: "“Nothing is too wonderful to be true, if it be consistent with the laws of nature.” — Michael Faraday",
  },
  {
    title: "A Scientist's Word for Your Morning! 📖",
    body: "“A man who dares to waste one hour of time has not discovered the value of life.” — Charles Darwin",
  },
  {
    title: "Good Morning! ☀️",
    body: "“Success can only come to you by courageous devotion to the task lying in front of you.” — C.V. Raman",
  },
  {
    title: "Start Your Day with Curiosity! 🚀",
    body: "“I have no special talents. I am only passionately curious.” — Albert Einstein",
  },
  {
    title: "Your Daily Dose of Science! 🔬",
    body: "“One never notices what has been done; one can only see what remains to be done.” — Marie Curie",
  },
  {
    title: "Rise and Discover! 🌅",
    body: "“Discovery consists of seeing what everybody has seen and thinking what nobody has thought.” — Albert Szent-Györgyi",
  },
  {
    title: "Today's Spark of Inspiration! ⚡",
    body: "“However difficult life may seem, there is always something you can do and succeed at.” — Stephen Hawking",
  },
  {
    title: "Wake Up and Wonder! 🌍",
    body: "“Excellence is a continuous process and not an accident.” — A.P.J. Abdul Kalam",
  },
  {
    title: "Fuel Your Mind! 🧠",
    body: "“Science and everyday life cannot and should not be separated.” — Rosalind Franklin",
  },
  {
    title: "A Scientist's Word for Your Morning! 📖",
    body: "“Life is like riding a bicycle. To keep your balance you must keep moving.” — Albert Einstein",
  },
  {
    title: "Good Morning! ☀️",
    body: "“The true laboratory is the mind, where behind illusions we uncover the laws of truth.” — Jagadish Chandra Bose",
  },
  {
    title: "Start Your Day with Curiosity! 🚀",
    body: "“Let me tell you the secret that has led me to my goal. My strength lies solely in my tenacity.” — Louis Pasteur",
  },
  {
    title: "Your Daily Dose of Science! 🔬",
    body: "“What you do makes a difference, and you have to decide what kind of difference you want to make.” — Jane Goodall",
  },
  {
    title: "Rise and Discover! 🌅",
    body: "“The best way to have a good idea is to have lots of ideas.” — Linus Pauling",
  },
  {
    title: "Today's Spark of Inspiration! ⚡",
    body: "“Small aim is a crime; have great aim.” — A.P.J. Abdul Kalam",
  },
  {
    title: "Wake Up and Wonder! 🌍",
    body: "“Don't let anyone rob you of your imagination, your creativity, or your curiosity.” — Mae Jemison",
  },
  {
    title: "Fuel Your Mind! 🧠",
    body: "“Try not to become a man of success, but rather try to become a man of value.” — Albert Einstein",
  },
  {
    title: "A Scientist's Word for Your Morning! 📖",
    body: "“If I have done the public any service this way, it is due to nothing but industry and patient thought.” — Isaac Newton",
  },
  {
    title: "Good Morning! ☀️",
    body: "“I learned very early the difference between knowing the name of something and knowing something.” — Richard Feynman",
  },
  {
    title: "Start Your Day with Curiosity! 🚀",
    body: "“Like what you do, and then you will do your best.” — Katherine Johnson",
  },
  {
    title: "Your Daily Dose of Science! 🔬",
    body: "“Imagination will often carry us to worlds that never were. But without it we go nowhere.” — Carl Sagan",
  },
  {
    title: "Rise and Discover! 🌅",
    body: "“I was taught that the way of progress was neither swift nor easy.” — Marie Curie",
  },
  {
    title: "Today's Spark of Inspiration! ⚡",
    body: "“Learning gives creativity, creativity leads to thinking, thinking provides knowledge, knowledge makes you great.” — A.P.J. Abdul Kalam",
  },
  {
    title: "Wake Up and Wonder! 🌍",
    body: "“The secret is comprised in three words — work, finish, publish.” — Michael Faraday",
  },
  {
    title: "Fuel Your Mind! 🧠",
    body: "“Every man can, if he so desires, become the sculptor of his own brain.” — Santiago Ramón y Cajal",
  },
  {
    title: "A Scientist's Word for Your Morning! 📖",
    body: "“Do not worry about your difficulties in mathematics; I can assure you that mine are still greater.” — Albert Einstein",
  },
  {
    title: "Good Morning! ☀️",
    body: "“Never be limited by other people's limited imaginations.” — Mae Jemison",
  },
  {
    title: "Start Your Day with Curiosity! 🚀",
    body: "“It is not enough to have a good mind; the main thing is to use it well.” — René Descartes",
  },
  {
    title: "Your Daily Dose of Science! 🔬",
    body: "“I am burning with a desire to do physics.” — Homi J. Bhabha",
  },
  {
    title: "Rise and Discover! 🌅",
    body: "“Above all, don't fear difficult moments. The best comes from them.” — Rita Levi-Montalcini",
  },
  {
    title: "Today's Spark of Inspiration! ⚡",
    body: "“Try to make sense of what you see, and wonder about what makes the universe exist. Be curious.” — Stephen Hawking",
  },
  {
    title: "Wake Up and Wonder! 🌍",
    body: "“All of us do not have equal talent. But, all of us have an equal opportunity to develop our talents.” — A.P.J. Abdul Kalam",
  },
  {
    title: "Fuel Your Mind! 🧠",
    body: "“First principle: never to let one's self be beaten down by persons or by events.” — Marie Curie",
  },
  {
    title: "A Scientist's Word for Your Morning! 📖",
    body: "“Give me a place to stand, and I will move the earth.” — Archimedes",
  },
  {
    title: "Good Morning! ☀️",
    body: "“It is difficult to say what is impossible, for the dream of yesterday is the hope of today and the reality of tomorrow.” — Robert H. Goddard",
  },
  {
    title: "Start Your Day with Curiosity! 🚀",
    body: "“The more I study, the more insatiable do I feel my genius for it to be.” — Ada Lovelace",
  },
  {
    title: "Your Daily Dose of Science! 🔬",
    body: "“I have always maintained that, excepting fools, men did not differ much in intellect, only in zeal and hard work.” — Charles Darwin",
  },
  {
    title: "Rise and Discover! 🌅",
    body: "“We must be second to none in the application of advanced technologies to the real problems of man and society.” — Vikram Sarabhai",
  },
  {
    title: "Today's Spark of Inspiration! ⚡",
    body: "“If it disagrees with experiment, it is wrong. In that simple statement is the key to science.” — Richard Feynman",
  },
  {
    title: "Wake Up and Wonder! 🌍",
    body: "“Don't be afraid to reach for the stars. I believe a good education can take you anywhere on Earth and beyond.” — Ellen Ochoa",
  },
  {
    title: "Fuel Your Mind! 🧠",
    body: "“One should not pursue goals that are easily achieved. One must develop an instinct for what one can just barely achieve through one's greatest efforts.” — Albert Einstein",
  },
  {
    title: "A Scientist's Word for Your Morning! 📖",
    body: "“Man needs his difficulties because they are necessary to enjoy success.” — A.P.J. Abdul Kalam",
  },
  {
    title: "Good Morning! ☀️",
    body: "“But still try, for who knows what is possible?” — Michael Faraday",
  },
  {
    title: "Start Your Day with Curiosity! 🚀",
    body: "“Don't let others discourage you or tell you that you can't do it.” — Gertrude B. Elion",
  },
  {
    title: "Your Daily Dose of Science! 🔬",
    body: "“The reward for work well done is the opportunity to do more.” — Jonas Salk",
  },
  {
    title: "Rise and Discover! 🌅",
    body: "“We haven't the money, so we've got to think.” — Ernest Rutherford",
  },
  {
    title: "Today's Spark of Inspiration! ⚡",
    body: "“I attribute my success to this — I never gave or took any excuse.” — Florence Nightingale",
  },
  {
    title: "Wake Up and Wonder! 🌍",
    body: "“Thinking should become your capital asset, no matter whatever ups and downs you come across in your life.” — A.P.J. Abdul Kalam",
  },
  {
    title: "Fuel Your Mind! 🧠",
    body: "“Never lose a holy curiosity.” — Albert Einstein",
  },
  {
    title: "A Scientist's Word for Your Morning! 📖",
    body: "“Self-education is, I firmly believe, the only kind of education there is.” — Isaac Asimov",
  },
  {
    title: "Good Morning! ☀️",
    body: "“Satisfaction of one's curiosity is one of the greatest sources of happiness in life.” — Linus Pauling",
  },
  {
    title: "Start Your Day with Curiosity! 🚀",
    body: "“You have no responsibility to live up to what other people think you ought to accomplish.” — Richard Feynman",
  },
  {
    title: "Your Daily Dose of Science! 🔬",
    body: "“When you do the common things in life in an uncommon way, you will command the attention of the world.” — George Washington Carver",
  },
  {
    title: "Rise and Discover! 🌅",
    body: "“Education is the key to unlock the golden door of freedom.” — George Washington Carver",
  },
  {
    title: "Today's Spark of Inspiration! ⚡",
    body: "“You cannot hope to build a better world without improving the individuals.” — Marie Curie",
  },
  {
    title: "Wake Up and Wonder! 🌍",
    body: "“Every vision is a joke until the first man accomplishes it; once realized, it becomes commonplace.” — Robert H. Goddard",
  },
  {
    title: "Fuel Your Mind! 🧠",
    body: "“My message, especially to young people, is to have courage to think differently, courage to invent, to travel the unexplored path.” — A.P.J. Abdul Kalam",
  },
  {
    title: "A Scientist's Word for Your Morning! 📖",
    body: "“What I cannot create, I do not understand.” — Richard Feynman",
  },
  {
    title: "Good Morning! ☀️",
    body: "“Science knows no country, because knowledge belongs to humanity.” — Louis Pasteur",
  },
  {
    title: "Start Your Day with Curiosity! 🚀",
    body: "“If you know you are on the right track, if you have this inner knowledge, then nobody can turn you off… no matter what they say.” — Barbara McClintock",
  },
  {
    title: "Your Daily Dose of Science! 🔬",
    body: "“Life need not be easy, provided only that it is not empty.” — Lise Meitner",
  },
  {
    title: "Rise and Discover! 🌅",
    body: "“Work gives you meaning and purpose, and life is empty without it.” — Stephen Hawking",
  },
  {
    title: "Today's Spark of Inspiration! ⚡",
    body: "“Imagination is the Discovering Faculty, pre-eminently.” — Ada Lovelace",
  },
  {
    title: "Wake Up and Wonder! 🌍",
    body: "“It is by logic that we prove, but by intuition that we discover.” — Henri Poincaré",
  },
  {
    title: "Fuel Your Mind! 🧠",
    body: "“An expert is a man who has made all the mistakes which can be made in a very narrow field.” — Niels Bohr",
  },
  {
    title: "A Scientist's Word for Your Morning! 📖",
    body: "“It is the supreme art of the teacher to awaken joy in creative expression and knowledge.” — Albert Einstein",
  },
  {
    title: "Good Morning! ☀️",
    body: "“You have to dream before your dreams can come true.” — A.P.J. Abdul Kalam",
  },
  {
    title: "Start Your Day with Curiosity! 🚀",
    body: "“Every individual matters. Every individual has a role to play. Every individual makes a difference.” — Jane Goodall",
  },
  {
    title: "Your Daily Dose of Science! 🔬",
    body: "“Truth is ever to be found in simplicity, and not in the multiplicity and confusion of things.” — Isaac Newton",
  },
  {
    title: "Rise and Discover! 🌅",
    body: "“Science is nothing but trained and organized common sense.” — Thomas Henry Huxley",
  },
  {
    title: "Today's Spark of Inspiration! ⚡",
    body: "“Hope lies in dreams, in imagination, and in the courage of those who dare to make dreams into reality.” — Jonas Salk",
  },
  {
    title: "Wake Up and Wonder! 🌍",
    body: "“There are no small problems. Problems that appear small are large problems that are not understood.” — Santiago Ramón y Cajal",
  },
  {
    title: "Fuel Your Mind! 🧠",
    body: "“Don't let anyone keep you down for silly reasons such as who you are.” — Vera Rubin",
  },
  {
    title: "A Scientist's Word for Your Morning! 📖",
    body: "“It's your place in the world; it's your life. Go on and do all you can with it, and make it the life you want to live.” — Mae Jemison",
  },
  {
    title: "Good Morning! ☀️",
    body: "“In questions of science, the authority of a thousand is not worth the humble reasoning of a single individual.” — Galileo Galilei",
  },
  {
    title: "Start Your Day with Curiosity! 🚀",
    body: "“Science is the belief in the ignorance of experts.” — Richard Feynman",
  },
  {
    title: "Your Daily Dose of Science! 🔬",
    body: "“I love fools' experiments. I am always making them.” — Charles Darwin",
  },
  {
    title: "Rise and Discover! 🌅",
    body: "“Knowledge itself is power.” — Francis Bacon",
  },
  {
    title: "Today's Spark of Inspiration! ⚡",
    body: "“Study nature, not books.” — Louis Agassiz",
  },
  {
    title: "Wake Up and Wonder! 🌍",
    body: "“Earth is the cradle of humanity, but one cannot live in the cradle forever.” — Konstantin Tsiolkovsky",
  },
  {
    title: "Fuel Your Mind! 🧠",
    body: "“We can only see a short distance ahead, but we can see plenty there that needs to be done.” — Alan Turing",
  },
  {
    title: "A Scientist's Word for Your Morning! 📖",
    body: "“Only a life lived for others is a life worthwhile.” — Albert Einstein",
  },
  {
    title: "Good Morning! ☀️",
    body: "“We make our world significant by the courage of our questions and the depth of our answers.” — Carl Sagan",
  },
  {
    title: "Start Your Day with Curiosity! 🚀",
    body: "“Did you learn that from a book or did you observe it yourself?” — Maria Mitchell",
  },
  {
    title: "Your Daily Dose of Science! 🔬",
    body: "“I do not think there is any thrill that can go through the human heart like that felt by the inventor as he sees some creation of the brain unfolding to success.” — Nikola Tesla",
  },
  {
    title: "Rise and Discover! 🌅",
    body: "“The greatest danger to our future is apathy.” — Jane Goodall",
  },
];

const EVENING_MESSAGES = [
  {
    title: "Good Evening! 🌟",
    body: "“The most beautiful thing we can experience is the mysterious. It is the source of all true art and science.” — Albert Einstein",
  },
  {
    title: "A Little Science Before the Day Ends! 🌙",
    body: "“We are a way for the cosmos to know itself.” — Carl Sagan",
  },
  {
    title: "Keep Your Curiosity Alive! 💡",
    body: "“Look at the sky. We are not alone. The whole universe is friendly to us.” — A.P.J. Abdul Kalam",
  },
  {
    title: "Evening Reflection! 🌌",
    body: "“I seem to have been only like a boy playing on the sea-shore… whilst the great ocean of truth lay all undiscovered before me.” — Isaac Newton",
  },
  {
    title: "Look Up at the Stars! 🔭",
    body: "“When you look at the stars and the galaxy, you feel that you are not just from any particular piece of land, but from the solar system.” — Kalpana Chawla",
  },
  {
    title: "End Your Day Inspired! 🌠",
    body: "“I am among those who think that science has great beauty.” — Marie Curie",
  },
  {
    title: "A Thought to Sleep On! 💭",
    body: "“The cosmos is within us. We are made of star-stuff.” — Carl Sagan",
  },
  {
    title: "Wisdom for the Night! ✨",
    body: "“The simple is the seal of the true and beauty is the splendour of truth.” — Subrahmanyan Chandrasekhar",
  },
  {
    title: "Good Evening! 🌟",
    body: "“I think it's much more interesting to live not knowing than to have answers which might be wrong.” — Richard Feynman",
  },
  {
    title: "A Little Science Before the Day Ends! 🌙",
    body: "“Equipped with his five senses, man explores the universe around him and calls the adventure Science.” — Edwin Hubble",
  },
  {
    title: "Keep Your Curiosity Alive! 💡",
    body: "“The pursuit of truth and beauty is a sphere of activity in which we are permitted to remain children all our lives.” — Albert Einstein",
  },
  {
    title: "Evening Reflection! 🌌",
    body: "“From so simple a beginning endless forms most beautiful and most wonderful have been, and are being, evolved.” — Charles Darwin",
  },
  {
    title: "Look Up at the Stars! 🔭",
    body: "“Philosophy is written in this grand book, the universe, which stands continually open to our gaze.” — Galileo Galilei",
  },
  {
    title: "End Your Day Inspired! 🌠",
    body: "“A scientist in his laboratory is not a mere technician: he is also a child placed before natural phenomena which impress him like a fairy tale.” — Marie Curie",
  },
  {
    title: "A Thought to Sleep On! 💭",
    body: "“Scientific thought and its creation is the common and shared heritage of mankind.” — Abdus Salam",
  },
  {
    title: "Wisdom for the Night! ✨",
    body: "“My goal is simple. It is a complete understanding of the universe, why it is as it is and why it exists at all.” — Stephen Hawking",
  },
  {
    title: "Good Evening! 🌟",
    body: "“All that is necessary for faith is the belief that by doing our best we shall come nearer to success.” — Rosalind Franklin",
  },
  {
    title: "A Little Science Before the Day Ends! 🌙",
    body: "“Understanding is a kind of ecstasy.” — Carl Sagan",
  },
  {
    title: "Keep Your Curiosity Alive! 💡",
    body: "“Only if we understand, will we care. Only if we care, will we help. Only if we help shall all be saved.” — Jane Goodall",
  },
  {
    title: "Evening Reflection! 🌌",
    body: "“Love is a better teacher than duty.” — Albert Einstein",
  },
  {
    title: "Look Up at the Stars! 🔭",
    body: "“Let us sacrifice our today so that our children can have a better tomorrow.” — A.P.J. Abdul Kalam",
  },
  {
    title: "End Your Day Inspired! 🌠",
    body: "“The reward of the young scientist is the emotional thrill of being the first person in the history of the world to see something or to understand something.” — Cecilia Payne-Gaposchkin",
  },
  {
    title: "A Thought to Sleep On! 💭",
    body: "“Plato is my friend, Aristotle is my friend, but my greatest friend is truth.” — Isaac Newton",
  },
  {
    title: "Wisdom for the Night! ✨",
    body: "“How wonderful that we have met with a paradox. Now we have some hope of making progress.” — Niels Bohr",
  },
  {
    title: "Good Evening! 🌟",
    body: "“It is not half so important to know as to feel.” — Rachel Carson",
  },
  {
    title: "A Little Science Before the Day Ends! 🌙",
    body: "“The real prize is finding something new out there.” — Vera Rubin",
  },
  {
    title: "Keep Your Curiosity Alive! 💡",
    body: "“Books break the shackles of time, proof that humans can work magic.” — Carl Sagan",
  },
  {
    title: "Evening Reflection! 🌌",
    body: "“Ignorance more frequently begets confidence than does knowledge.” — Charles Darwin",
  },
  {
    title: "Look Up at the Stars! 🔭",
    body: "“What we observe is not nature itself, but nature exposed to our method of questioning.” — Werner Heisenberg",
  },
  {
    title: "End Your Day Inspired! 🌠",
    body: "“Curiosity is a delicate little plant which, aside from stimulation, stands mainly in need of freedom.” — Albert Einstein",
  },
  {
    title: "A Thought to Sleep On! 💭",
    body: "“The scientific man does not aim at an immediate result. His duty is to lay the foundation for those who are to come.” — Nikola Tesla",
  },
  {
    title: "Wisdom for the Night! ✨",
    body: "“Science makes people reach selflessly for truth and objectivity.” — Lise Meitner",
  },
  {
    title: "Good Evening! 🌟",
    body: "“The pursuit of science has often been compared to the scaling of mountains, high and not so high.” — Subrahmanyan Chandrasekhar",
  },
  {
    title: "A Little Science Before the Day Ends! 🌙",
    body: "“We are just an advanced breed of monkeys on a minor planet of a very average star. But we can understand the Universe. That makes us something very special.” — Stephen Hawking",
  },
  {
    title: "Keep Your Curiosity Alive! 💡",
    body: "“Thoroughly conscious ignorance is the prelude to every real advance in science.” — James Clerk Maxwell",
  },
  {
    title: "Evening Reflection! 🌌",
    body: "“Science progresses best when observations force us to alter our preconceptions.” — Vera Rubin",
  },
  {
    title: "Look Up at the Stars! 🔭",
    body: "“If the result confirms the hypothesis, then you've made a measurement. If the result is contrary to the hypothesis, then you've made a discovery.” — Enrico Fermi",
  },
  {
    title: "End Your Day Inspired! 🌠",
    body: "“Whoever is careless with the truth in small matters cannot be trusted with important matters.” — Albert Einstein",
  },
  {
    title: "A Thought to Sleep On! 💭",
    body: "“One sometimes finds what one is not looking for.” — Alexander Fleming",
  },
  {
    title: "Wisdom for the Night! ✨",
    body: "“Those who contemplate the beauty of the earth find reserves of strength that will endure as long as life lasts.” — Rachel Carson",
  },
  {
    title: "Good Evening! 🌟",
    body: "“Do not let yourselves be tainted by a barren scepticism.” — Louis Pasteur",
  },
  {
    title: "A Little Science Before the Day Ends! 🌙",
    body: "“The sea, once it casts its spell, holds one in its net of wonder forever.” — Jacques Cousteau",
  },
  {
    title: "Keep Your Curiosity Alive! 💡",
    body: "“Sit down before fact as a little child, be prepared to give up every preconceived notion.” — Thomas Henry Huxley",
  },
  {
    title: "Evening Reflection! 🌌",
    body: "“It is what we know already that often prevents us from learning.” — Claude Bernard",
  },
  {
    title: "Look Up at the Stars! 🔭",
    body: "“Exploration is in our nature. We began as wanderers, and we are wanderers still.” — Carl Sagan",
  },
  {
    title: "End Your Day Inspired! 🌠",
    body: "“We should not give up and we should not allow the problem to defeat us.” — A.P.J. Abdul Kalam",
  },
  {
    title: "A Thought to Sleep On! 💭",
    body: "“The process of scientific discovery is, in effect, a continual flight from wonder.” — Albert Einstein",
  },
  {
    title: "Wisdom for the Night! ✨",
    body: "“To kill an error is as good a service as, and sometimes even better than, the establishing of a new truth or fact.” — Charles Darwin",
  },
  {
    title: "Good Evening! 🌟",
    body: "“It is not knowledge, but the act of learning, not possession but the act of getting there, which grants the greatest enjoyment.” — Carl Friedrich Gauss",
  },
  {
    title: "A Little Science Before the Day Ends! 🌙",
    body: "“Although I cannot move and I have to speak through a computer, in my mind I am free.” — Stephen Hawking",
  },
  {
    title: "Keep Your Curiosity Alive! 💡",
    body: "“I, too, can see the stars on a desert night, and feel them. But do I see less or more?” — Richard Feynman",
  },
  {
    title: "Evening Reflection! 🌌",
    body: "“Without your involvement you can't succeed. With your involvement, you can't fail.” — A.P.J. Abdul Kalam",
  },
  {
    title: "Look Up at the Stars! 🔭",
    body: "“When you can measure what you are speaking about, and express it in numbers, you know something about it.” — Lord Kelvin",
  },
  {
    title: "End Your Day Inspired! 🌠",
    body: "“The universe is under no obligation to make sense to you.” — Neil deGrasse Tyson",
  },
  {
    title: "A Thought to Sleep On! 💭",
    body: "“We must not forget that when radium was discovered no one knew that it would prove useful in hospitals.” — Marie Curie",
  },
  {
    title: "Wisdom for the Night! ✨",
    body: "“If a child is to keep alive his inborn sense of wonder, he needs the companionship of at least one adult who can share it.” — Rachel Carson",
  },
  {
    title: "Good Evening! 🌟",
    body: "“The deep things in science are not found because they are useful; they are found because it was possible to find them.” — J. Robert Oppenheimer",
  },
  {
    title: "A Little Science Before the Day Ends! 🌙",
    body: "“We especially need imagination in science.” — Maria Mitchell",
  },
  {
    title: "Keep Your Curiosity Alive! 💡",
    body: "“The beauty of a living thing is not the atoms that go into it, but the way those atoms are put together.” — Carl Sagan",
  },
  {
    title: "Evening Reflection! 🌌",
    body: "“Great spirits have always encountered violent opposition from mediocre minds.” — Albert Einstein",
  },
  {
    title: "Look Up at the Stars! 🔭",
    body: "“An expert is someone who knows some of the worst mistakes that can be made in his subject, and how to avoid them.” — Werner Heisenberg",
  },
  {
    title: "End Your Day Inspired! 🌠",
    body: "“The good thing about science is that it's true whether or not you believe in it.” — Neil deGrasse Tyson",
  },
  {
    title: "A Thought to Sleep On! 💭",
    body: "“Nature is our kindest friend and best critic in experimental science if we only allow her intimations to fall unbiased on our minds.” — Michael Faraday",
  },
  {
    title: "Wisdom for the Night! ✨",
    body: "“To succeed in your mission, you must have single-minded devotion to your goal.” — A.P.J. Abdul Kalam",
  },
  {
    title: "Good Evening! 🌟",
    body: "“Life would be tragic if it weren't funny.” — Stephen Hawking",
  },
  {
    title: "A Little Science Before the Day Ends! 🌙",
    body: "“We are usually convinced more easily by reasons we have found ourselves than by those which have occurred to others.” — Blaise Pascal",
  },
  {
    title: "Keep Your Curiosity Alive! 💡",
    body: "“I never think of the future — it comes soon enough.” — Albert Einstein",
  },
  {
    title: "Evening Reflection! 🌌",
    body: "“All adventures, especially into new territory, are scary.” — Sally Ride",
  },
  {
    title: "Look Up at the Stars! 🔭",
    body: "“Man can learn nothing except by going from the known to the unknown.” — Claude Bernard",
  },
  {
    title: "End Your Day Inspired! 🌠",
    body: "“The history of astronomy is a history of receding horizons.” — Edwin Hubble",
  },
  {
    title: "A Thought to Sleep On! 💭",
    body: "“It's the little things citizens do. That's what will make the difference.” — Wangari Maathai",
  },
  {
    title: "Wisdom for the Night! ✨",
    body: "“Look again at that dot. That's here. That's home. That's us.” — Carl Sagan",
  },
  {
    title: "Good Evening! 🌟",
    body: "“If a man will begin with certainties, he shall end in doubts; but if he will be content to begin with doubts, he shall end in certainties.” — Francis Bacon",
  },
  {
    title: "A Little Science Before the Day Ends! 🌙",
    body: "“The progressive development of man is vitally dependent on invention.” — Nikola Tesla",
  },
  {
    title: "Keep Your Curiosity Alive! 💡",
    body: "“Imperfection, not perfection, is the final result of the programme written into that formidably complex engine that is the human brain.” — Rita Levi-Montalcini",
  },
  {
    title: "Evening Reflection! 🌌",
    body: "“Concern for man himself and his fate must always form the chief interest of all technical endeavours.” — Albert Einstein",
  },
  {
    title: "Look Up at the Stars! 🔭",
    body: "“Man is but a reed, the most feeble thing in nature, but he is a thinking reed.” — Blaise Pascal",
  },
  {
    title: "End Your Day Inspired! 🌠",
    body: "“People protect what they love.” — Jacques Cousteau",
  },
  {
    title: "A Thought to Sleep On! 💭",
    body: "“The best brains of the nation may be found on the last benches of the classroom.” — A.P.J. Abdul Kalam",
  },
  {
    title: "Wisdom for the Night! ✨",
    body: "“We have peered into a new world and have seen that it is more mysterious and more complex than we had imagined.” — Vera Rubin",
  },
  {
    title: "Good Evening! 🌟",
    body: "“If you would be a real seeker after truth, it is necessary that at least once in your life you doubt, as far as possible, all things.” — René Descartes",
  },
  {
    title: "A Little Science Before the Day Ends! 🌙",
    body: "“You cannot get through a single day without having an impact on the world around you.” — Jane Goodall",
  },
  {
    title: "Keep Your Curiosity Alive! 💡",
    body: "“For small creatures such as we the vastness is bearable only through love.” — Carl Sagan",
  },
  {
    title: "Evening Reflection! 🌌",
    body: "“Mathematics is the queen of the sciences.” — Carl Friedrich Gauss",
  },
  {
    title: "Look Up at the Stars! 🔭",
    body: "“No water, no life. No blue, no green.” — Sylvia Earle",
  },
  {
    title: "End Your Day Inspired! 🌠",
    body: "“Peace cannot be kept by force; it can only be achieved by understanding.” — Albert Einstein",
  },
  {
    title: "A Thought to Sleep On! 💭",
    body: "“That brain of mine is something more than merely mortal; as time will show.” — Ada Lovelace",
  },
  {
    title: "Wisdom for the Night! ✨",
    body: "“Extraordinary claims require extraordinary evidence.” — Carl Sagan",
  },
  {
    title: "Good Evening! 🌟",
    body: "“Weakness of attitude becomes weakness of character.” — Albert Einstein",
  },
  {
    title: "A Little Science Before the Day Ends! 🌙",
    body: "“The world is my country, science my religion.” — Christiaan Huygens",
  },
  {
    title: "Keep Your Curiosity Alive! 💡",
    body: "“I don't feel frightened by not knowing things.” — Richard Feynman",
  },
  {
    title: "Evening Reflection! 🌌",
    body: "“There is grandeur in this view of life.” — Charles Darwin",
  },
  {
    title: "Look Up at the Stars! 🔭",
    body: "“We are part of this universe; we are in this universe, but perhaps more important than both of those facts, is that the universe is in us.” — Neil deGrasse Tyson",
  },
  {
    title: "End Your Day Inspired! 🌠",
    body: "“Read not to contradict and confute, nor to believe and take for granted, but to weigh and consider.” — Francis Bacon",
  },
  {
    title: "A Thought to Sleep On! 💭",
    body: "“The more clearly we can focus our attention on the wonders and realities of the universe about us, the less taste we shall have for destruction.” — Rachel Carson",
  },
  {
    title: "Wisdom for the Night! ✨",
    body: "“Science… means unresting endeavour and continually progressing development toward an aim which the poetic intuition may apprehend, but which the intellect can never fully grasp.” — Max Planck",
  },
  {
    title: "Good Evening! 🌟",
    body: "“Nature has a simplicity and therefore a great beauty.” — Richard Feynman",
  },
  {
    title: "A Little Science Before the Day Ends! 🌙",
    body: "“It is far better to grasp the universe as it really is than to persist in delusion, however satisfying and reassuring.” — Carl Sagan",
  },
  {
    title: "Keep Your Curiosity Alive! 💡",
    body: "“Science is not only compatible with spirituality; it is a profound source of spirituality.” — Carl Sagan",
  },
  {
    title: "Evening Reflection! 🌌",
    body: "“If facts are the seeds that later produce knowledge and wisdom, then the emotions and the impressions of the senses are the fertile soil in which the seeds must grow.” — Rachel Carson",
  },
];

const getRandomMessage = (messages) =>
  messages[Math.floor(Math.random() * messages.length)];

const sendDailyMotivation = async (period) => {
  try {
    const message =
      period === "morning"
        ? getRandomMessage(MORNING_MESSAGES)
        : getRandomMessage(EVENING_MESSAGES);

    const result = await sendNotificationToAllStudents({
      ...message,
      notificationType: "daily_quote",
      data: {
        type: "daily_quote",
        period,
      },
    });

    console.log(`${period} motivation notification result:`, result);
  } catch (error) {
    console.error(`${period} motivation notification error:`, error);
  }
};

const sendInactiveReminders = async () => {
  try {
    const now = new Date();

    const cutoffDate = new Date(
      now.getTime() - INACTIVE_DAYS * 24 * 60 * 60 * 1000,
    );

    const reminderCooldownDate = new Date(
      now.getTime() - INACTIVE_DAYS * 24 * 60 * 60 * 1000,
    );

    const inactiveStudents = await prisma.user.findMany({
      where: {
        role: { in: ["STUDENT", "PREMIUM_STUDENT"] },
        isActive: true,
        notificationsEnabled: true,
        inactiveReminderNotifications: true,
        fcmToken: { not: null },
        lastActiveAt: {
          lte: cutoffDate,
        },
        OR: [
          { lastInactiveReminderAt: null },
          {
            lastInactiveReminderAt: {
              lte: reminderCooldownDate,
            },
          },
        ],
      },
      select: {
        id: true,
      },
    });

    console.log(
      `Found ${inactiveStudents.length} students eligible for inactive reminders.`,
    );

    for (const student of inactiveStudents) {
      const result = await sendNotificationToUser({
        userId: student.id,
        notificationType: "inactive_reminder",
        title: "We Miss You! 👋",
        body: "There are more fascinating science stories waiting for you. Come back and explore!",
        data: {
          type: "inactive_reminder",
        },
      });

      if (result.success && !result.skipped) {
        await prisma.user.update({
          where: {
            id: student.id,
          },
          data: {
            lastInactiveReminderAt: new Date(),
          },
        });

        console.log(`Inactive reminder sent to user ${student.id}`);
      } else {
        console.log(
          `Inactive reminder not sent to user ${student.id}:`,
          result.reason,
        );
      }
    }
  } catch (error) {
    console.error("Inactive reminder job failed:", error);
  }
};

let jobsStarted = false;

const startNotificationJobs = () => {
  if (jobsStarted) {
    console.log("Notification jobs are already running.");
    return;
  }

  jobsStarted = true;

  // Every day at 7:00 AM IST.
  cron.schedule("0 7 * * *", () => sendDailyMotivation("morning"), {
    timezone: TIME_ZONE,
  });

  // Every day at 5:00 PM IST.
  cron.schedule("0 17 * * *", () => sendDailyMotivation("evening"), {
    timezone: TIME_ZONE,
  });

  // Check inactive students every day at 10:00 AM IST.
  cron.schedule("0 10 * * *", sendInactiveReminders, { timezone: TIME_ZONE });

  console.log("Notification jobs started (Asia/Kolkata).");
};

export { startNotificationJobs };
