import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

interface ChartRecord {
  year: number;
  week: string;
  rank: number;
  title: string;
  artist: string;
}

// Representative hits by decade for the Time Machine feature
const HITS: { year: number; title: string; artist: string }[] = [
  // 1960s
  { year: 1960, title: "Theme From A Summer Place", artist: "Percy Faith" },
  { year: 1960, title: "Are You Lonesome To-Night?", artist: "Elvis Presley" },
  { year: 1961, title: "Tossin' And Turnin'", artist: "Bobby Lewis" },
  { year: 1961, title: "I Fall To Pieces", artist: "Patsy Cline" },
  { year: 1962, title: "Stranger On The Shore", artist: "Mr. Acker Bilk" },
  { year: 1962, title: "Sherry", artist: "The Four Seasons" },
  { year: 1963, title: "Sugar Shack", artist: "Jimmy Gilmer & The Fireballs" },
  { year: 1963, title: "He's So Fine", artist: "The Chiffons" },
  { year: 1964, title: "I Want To Hold Your Hand", artist: "The Beatles" },
  { year: 1964, title: "She Loves You", artist: "The Beatles" },
  { year: 1965, title: "Wooly Bully", artist: "Sam The Sham & The Pharaohs" },
  { year: 1965, title: "Satisfaction", artist: "The Rolling Stones" },
  { year: 1966, title: "The Ballad Of The Green Berets", artist: "SSgt Barry Sadler" },
  { year: 1966, title: "Good Vibrations", artist: "The Beach Boys" },
  { year: 1967, title: "To Sir With Love", artist: "Lulu" },
  { year: 1967, title: "Light My Fire", artist: "The Doors" },
  { year: 1968, title: "Hey Jude", artist: "The Beatles" },
  { year: 1968, title: "People Got To Be Free", artist: "The Rascals" },
  { year: 1969, title: "Sugar Sugar", artist: "The Archies" },
  { year: 1969, title: "Aquarius/Let The Sunshine In", artist: "The 5th Dimension" },
  // 1970s
  { year: 1970, title: "Bridge Over Troubled Water", artist: "Simon & Garfunkel" },
  { year: 1970, title: "War", artist: "Edwin Starr" },
  { year: 1971, title: "Joy To The World", artist: "Three Dog Night" },
  { year: 1971, title: "Maggie May", artist: "Rod Stewart" },
  { year: 1972, title: "American Pie", artist: "Don McLean" },
  { year: 1972, title: "Alone Again (Naturally)", artist: "Gilbert O'Sullivan" },
  { year: 1973, title: "Tie A Yellow Ribbon Round The Ole Oak Tree", artist: "Tony Orlando & Dawn" },
  { year: 1973, title: "Killing Me Softly With His Song", artist: "Roberta Flack" },
  { year: 1974, title: "The Way We Were", artist: "Barbra Streisand" },
  { year: 1974, title: "Seasons In The Sun", artist: "Terry Jacks" },
  { year: 1975, title: "Love Will Keep Us Together", artist: "Captain & Tennille" },
  { year: 1975, title: "Bohemian Rhapsody", artist: "Queen" },
  { year: 1976, title: "Silly Love Songs", artist: "Wings" },
  { year: 1976, title: "Disco Duck", artist: "Rick Dees & His Cast Of Idiots" },
  { year: 1977, title: "Tonight's The Night", artist: "Rod Stewart" },
  { year: 1977, title: "I Just Want To Be Your Everything", artist: "Andy Gibb" },
  { year: 1978, title: "Shadow Dancing", artist: "Andy Gibb" },
  { year: 1978, title: "Stayin' Alive", artist: "Bee Gees" },
  { year: 1979, title: "My Sharona", artist: "The Knack" },
  { year: 1979, title: "Le Freak", artist: "Chic" },
  // 1980s
  { year: 1980, title: "Call Me", artist: "Blondie" },
  { year: 1980, title: "Another One Bites The Dust", artist: "Queen" },
  { year: 1981, title: "Bette Davis Eyes", artist: "Kim Carnes" },
  { year: 1981, title: "Physical", artist: "Olivia Newton-John" },
  { year: 1982, title: "I Love Rock 'N Roll", artist: "Joan Jett & The Blackhearts" },
  { year: 1982, title: "Ebony And Ivory", artist: "Paul McCartney & Stevie Wonder" },
  { year: 1983, title: "Every Breath You Take", artist: "The Police" },
  { year: 1983, title: "Billie Jean", artist: "Michael Jackson" },
  { year: 1984, title: "When Doves Cry", artist: "Prince" },
  { year: 1984, title: "Jump", artist: "Van Halen" },
  { year: 1985, title: "Careless Whisper", artist: "Wham!" },
  { year: 1985, title: "Like A Virgin", artist: "Madonna" },
  { year: 1986, title: "That's What Friends Are For", artist: "Dionne & Friends" },
  { year: 1986, title: "Walk Like An Egyptian", artist: "The Bangles" },
  { year: 1987, title: "Walk Like An Egyptian", artist: "The Bangles" },
  { year: 1987, title: "I Wanna Dance With Somebody", artist: "Whitney Houston" },
  { year: 1988, title: "Faith", artist: "George Michael" },
  { year: 1988, title: "Sweet Child O' Mine", artist: "Guns N' Roses" },
  { year: 1989, title: "Look Away", artist: "Chicago" },
  { year: 1989, title: "Like A Prayer", artist: "Madonna" },
  // 1990s
  { year: 1990, title: "Hold On", artist: "Wilson Phillips" },
  { year: 1990, title: "Vision Of Love", artist: "Mariah Carey" },
  { year: 1991, title: "(Everything I Do) I Do It For You", artist: "Bryan Adams" },
  { year: 1991, title: "Smells Like Teen Spirit", artist: "Nirvana" },
  { year: 1992, title: "End Of The Road", artist: "Boyz II Men" },
  { year: 1992, title: "I Will Always Love You", artist: "Whitney Houston" },
  { year: 1993, title: "I Will Always Love You", artist: "Whitney Houston" },
  { year: 1993, title: "Dreamlover", artist: "Mariah Carey" },
  { year: 1994, title: "The Sign", artist: "Ace Of Base" },
  { year: 1994, title: "All I Wanna Do", artist: "Sheryl Crow" },
  { year: 1995, title: "Gangsta's Paradise", artist: "Coolio ft. L.V." },
  { year: 1995, title: "Waterfalls", artist: "TLC" },
  { year: 1996, title: "Macarena", artist: "Los Del Rio" },
  { year: 1996, title: "One Sweet Day", artist: "Mariah Carey & Boyz II Men" },
  { year: 1997, title: "Something About The Way You Look Tonight", artist: "Elton John" },
  { year: 1997, title: "Un-Break My Heart", artist: "Toni Braxton" },
  { year: 1998, title: "The Boy Is Mine", artist: "Brandy & Monica" },
  { year: 1998, title: "My Heart Will Go On", artist: "Celine Dion" },
  { year: 1999, title: "Believe", artist: "Cher" },
  { year: 1999, title: "Livin' La Vida Loca", artist: "Ricky Martin" },
  // 2000s
  { year: 2000, title: "Breathe", artist: "Faith Hill" },
  { year: 2000, title: "Maria Maria", artist: "Santana ft. The Product G&B" },
  { year: 2001, title: "Hanging By A Moment", artist: "Lifehouse" },
  { year: 2001, title: "Family Affair", artist: "Mary J. Blige" },
  { year: 2002, title: "How You Remind Me", artist: "Nickelback" },
  { year: 2002, title: "Lose Yourself", artist: "Eminem" },
  { year: 2003, title: "In Da Club", artist: "50 Cent" },
  { year: 2003, title: "Crazy In Love", artist: "Beyoncé ft. Jay-Z" },
  { year: 2004, title: "Yeah!", artist: "Usher ft. Lil Jon & Ludacris" },
  { year: 2004, title: "The Way You Move", artist: "OutKast" },
  { year: 2005, title: "We Belong Together", artist: "Mariah Carey" },
  { year: 2005, title: "Gold Digger", artist: "Kanye West ft. Jamie Foxx" },
  { year: 2006, title: "Bad Day", artist: "Daniel Powter" },
  { year: 2006, title: "Temperature", artist: "Sean Paul" },
  { year: 2007, title: "Irreplaceable", artist: "Beyoncé" },
  { year: 2007, title: "The Sweet Escape", artist: "Gwen Stefani ft. Akon" },
  { year: 2008, title: "Low", artist: "Flo Rida ft. T-Pain" },
  { year: 2008, title: "Single Ladies (Put A Ring On It)", artist: "Beyoncé" },
  { year: 2009, title: "Boom Boom Pow", artist: "Black Eyed Peas" },
  { year: 2009, title: "Poker Face", artist: "Lady Gaga" },
  // 2010s
  { year: 2010, title: "TiK ToK", artist: "Ke$ha" },
  { year: 2010, title: "California Gurls", artist: "Katy Perry ft. Snoop Dogg" },
  { year: 2011, title: "Rolling In The Deep", artist: "Adele" },
  { year: 2011, title: "Party Rock Anthem", artist: "LMFAO ft. Lauren Bennett & GoonRock" },
  { year: 2012, title: "Somebody That I Used To Know", artist: "Gotye ft. Kimbra" },
  { year: 2012, title: "Gangnam Style", artist: "PSY" },
  { year: 2013, title: "Thrift Shop", artist: "Macklemore & Ryan Lewis ft. Wanz" },
  { year: 2013, title: "Blurred Lines", artist: "Robin Thicke ft. T.I. & Pharrell" },
  { year: 2014, title: "Happy", artist: "Pharrell Williams" },
  { year: 2014, title: "All About That Bass", artist: "Meghan Trainor" },
  { year: 2015, title: "Uptown Funk", artist: "Mark Ronson ft. Bruno Mars" },
  { year: 2015, title: "See You Again", artist: "Wiz Khalifa ft. Charlie Puth" },
  { year: 2016, title: "One Dance", artist: "Drake ft. WizKid & Kyla" },
  { year: 2016, title: "Work", artist: "Rihanna ft. Drake" },
  { year: 2017, title: "Shape Of You", artist: "Ed Sheeran" },
  { year: 2017, title: "Despacito", artist: "Luis Fonsi & Daddy Yankee ft. Justin Bieber" },
  { year: 2018, title: "God's Plan", artist: "Drake" },
  { year: 2018, title: "In My Feelings", artist: "Drake" },
  { year: 2019, title: "Old Town Road", artist: "Lil Nas X ft. Billy Ray Cyrus" },
  { year: 2019, title: "Bad Guy", artist: "Billie Eilish" },
  // 2020s
  { year: 2020, title: "Blinding Lights", artist: "The Weeknd" },
  { year: 2020, title: "Dynamite", artist: "BTS" },
  { year: 2021, title: "Drivers License", artist: "Olivia Rodrigo" },
  { year: 2021, title: "Levitating", artist: "Dua Lipa" },
  { year: 2022, title: "As It Was", artist: "Harry Styles" },
  { year: 2022, title: "About Damn Time", artist: "Lizzo" },
  { year: 2023, title: "Flowers", artist: "Miley Cyrus" },
  { year: 2023, title: "Kill Bill", artist: "SZA" },
  { year: 2024, title: "Espresso", artist: "Sabrina Carpenter" },
  { year: 2024, title: "APT.", artist: "ROSÉ & Bruno Mars" },
];

// Extra filler songs to pad each year to 100 entries
const FILLER: { title: string; artist: string }[] = [
  { title: "Summer Nights", artist: "Various Artists" },
  { title: "City Lights", artist: "Night Owl" },
  { title: "Heartbeat", artist: "The Echoes" },
  { title: "Golden Hour", artist: "Sunrise Band" },
  { title: "Midnight Drive", artist: "Neon Roads" },
  { title: "Electric Feel", artist: "Voltage" },
  { title: "Easy On Me", artist: "Smooth Tone" },
  { title: "Stay Awhile", artist: "The Drifters" },
  { title: "Neon Lights", artist: "Crystal Method" },
  { title: "Running Free", artist: "Open Road" },
];

async function main() {
  console.log("Starting seed...");

  await prisma.chartData.deleteMany();
  console.log("Cleared existing chart data.");

  const records: ChartRecord[] = [];
  const years = new Set(HITS.map((h) => h.year));

  for (const year of years) {
    const yearHits = HITS.filter((h) => h.year === year);
    // Add known hits at top ranks
    yearHits.forEach((hit, i) => {
      records.push({
        year,
        week: `${year}-01-01`,
        rank: i + 1,
        title: hit.title,
        artist: hit.artist,
      });
    });
    // Pad to 100 entries with filler
    for (let rank = yearHits.length + 1; rank <= 100; rank++) {
      const filler = FILLER[(rank - yearHits.length - 1) % FILLER.length]!;
      records.push({
        year,
        week: `${year}-01-01`,
        rank,
        title: filler.title,
        artist: filler.artist,
      });
    }
  }

  const BATCH = 500;
  let inserted = 0;
  for (let i = 0; i < records.length; i += BATCH) {
    await prisma.chartData.createMany({
      data: records.slice(i, i + BATCH),
      skipDuplicates: true,
    });
    inserted += Math.min(BATCH, records.length - i);
  }

  console.log(`Seed complete. Inserted ${inserted} chart records across ${years.size} years.`);
  console.log(`Coverage: ${Math.min(...years)} – ${Math.max(...years)}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
