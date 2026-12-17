/* The key papers of the Financial Investments lectures: the ones with a slide of their own or a stated result.
   Each entry says what the paper was about and what it found, in the slides' own terms and numbers.
   Numbers are written in English format; the app passes text through localizeText for the decimal comma. */

export type Paper = {
  id: string;
  /** As cited on the slides, e.g. "Fama and French (1992)". */
  cite: string;
  /** Surnames, in the paper's order (for the recall check). */
  authors: string[];
  year: number;
  /** Other years the slides give for the same paper. */
  altYears?: number[];
  journal?: string;
  /** Title, only where the slides quote it. */
  title?: string;
  /** Lecture id ('1' … '6', as in concepts.ts). */
  lecture: string;
  /** What it is known for, a few words, without the authors' names (it is shown next to unnamed findings). */
  topic: string;
  /** What the paper studied: the question, the data or the method (HTML). */
  about: string;
  /** What it found (HTML). */
  result: string;
  /** One line to recognise it by: used for multiple choice, matching and recall prompts (HTML). */
  short: string;
  /** Data, numbers and context from the slides (HTML). */
  details?: string[];
};

export const LECTURE_NAMES: Record<string, string> = {
  '1': 'The CAPM',
  '2': 'APT and the Efficient Market Hypothesis',
  '3': 'Portfolio Performance Evaluation',
  '4': 'Active Portfolio Management',
  '5': 'Estimation Error and Portfolio Construction',
  '6': 'Hedge Funds',
};

export const PAPERS: Paper[] = [
  /* ---------- Lecture 1: the CAPM ---------- */
  {
    id: 'sharpe64', cite: 'Sharpe (1964)', authors: ['Sharpe'], year: 1964, lecture: '1',
    topic: 'Deriving the CAPM',
    about: 'If every investor optimises à la Markowitz (same input list, one period, one risk-free rate for lending and borrowing, no taxes or trading costs), which risky portfolio do they hold and what expected return should each asset earn?',
    result: 'All investors hold the same risky portfolio, the market portfolio, mixed with the risk-free asset (the CML). In equilibrium an asset’s expected return depends only on its beta: E(r<sub>i</sub>) = r<sub>f</sub> + β<sub>i</sub>[E(r<sub>M</sub>) − r<sub>f</sub>], the security market line.',
    short: 'Derives the CAPM: everyone holds the market portfolio and expected returns are linear in beta.',
    details: ['Credited jointly to Sharpe (1964), Lintner (1965) and Mossin (1966).', 'Builds on Markowitz mean-variance optimisation.'],
  },
  {
    id: 'bjs72', cite: 'Black, Jensen, and Scholes (1972)', authors: ['Black', 'Jensen', 'Scholes'], year: 1972, lecture: '1',
    topic: 'Testing the CAPM with beta portfolios',
    about: 'Do portfolios sorted on beta earn the average returns the CAPM predicts?',
    result: 'Beta has only a weak relation with average returns: the empirical security market line is much flatter than the CAPM predicts, so low-beta portfolios earn positive alphas and high-beta portfolios negative ones.',
    short: 'Beta-sorted portfolios: the security market line is too flat, beta barely explains average returns.',
    details: ['A stylised fact in the lecture, listed together with Frazzini and Pedersen (2014).', 'Besides beta, other characteristics predict returns: size, book-to-market and P/E, momentum, earnings surprises.'],
  },
  {
    id: 'fp14', cite: 'Frazzini and Pedersen (2014)', authors: ['Frazzini', 'Pedersen'], year: 2014, journal: 'JFE', lecture: '1',
    topic: 'Betting against beta',
    about: 'Why is the security market line flat, and can investors earn money from it?',
    result: 'Investors who cannot (or will not) use leverage buy high-beta stocks for their embedded leverage, which bids up their prices. A portfolio long (levered) low-beta and short high-beta stocks earns significantly positive risk-adjusted returns.',
    short: 'Leverage constraints make high-beta stocks overpriced; betting against beta earns positive alpha.',
    details: ['On the slides: “Beta has a weak relation with expected returns”, with Black, Jensen, and Scholes (1972).', 'Same mechanism as Black’s (1972) zero-beta CAPM.'],
  },
  {
    id: 'black72', cite: 'Black (1972)', authors: ['Black'], year: 1972, lecture: '1',
    topic: 'Zero-beta CAPM',
    about: 'What does the CAPM become when investors are restricted from borrowing at the risk-free rate?',
    result: 'Investors who cannot lever up hold efficient portfolios above the tangency portfolio and so overprice high-beta stocks. Assets are priced relative to the market and its zero-beta companion: E(r<sub>i</sub>) = E(r<sub>Z</sub>) + β<sub>i</sub>[E(r<sub>M</sub>) − E(r<sub>Z</sub>)], with E(r<sub>Z</sub>) above r<sub>f</sub>, so the SML is flatter.',
    short: 'Without borrowing, the risk-free rate is replaced by the zero-beta portfolio: a flatter SML.',
    details: ['Every efficient portfolio except the global minimum-variance one has a zero-beta, inefficient companion.', 'Helps explain positive alphas on low-beta and negative alphas on high-beta stocks.'],
  },
  {
    id: 'roll77', cite: 'Roll (1977)', authors: ['Roll'], year: 1977, lecture: '1',
    topic: 'Critique of CAPM tests',
    about: 'Can the CAPM actually be tested?',
    result: 'The true market portfolio, which should include land, real estate, human capital, private businesses and bonds, cannot be observed. Tests can reject the efficiency of a proxy such as the S&amp;P 500, never of the true market portfolio.',
    short: 'The market portfolio is unobservable, so tests reject only a proxy, never the CAPM itself.',
    details: ['Recommends taking labour income and non-traded assets (human capital, real estate) into account.'],
  },
  {
    id: 'merton73', cite: 'Merton (1973)', authors: ['Merton'], year: 1973, lecture: '1',
    topic: 'Intertemporal CAPM (ICAPM)',
    about: 'What changes when investors solve a dynamic problem instead of a one-period one, and the investment opportunity set moves over time?',
    result: 'Investors also care about extra-market risks, state variables such as the risk-free rate, economic growth and inflation. Expected returns depend on the market beta plus the betas on hedging portfolios for those state variables: a multi-factor model.',
    short: 'Multi-period investors hedge shifts in the opportunity set: the market factor plus hedging portfolios.',
    details: ['Example: if r<sub>f</sub> falls, the same wealth supports less future consumption; the investor feels poorer.', 'Which hedging portfolios matter depends on the investor (a pensioner and inflation).', 'Yet multi-period optimisation does not consistently beat one-period optimisation in practice (Ang, 2014).'],
  },
  {
    id: 'bbk21', cite: 'Barroso, Boons, and Karehnke (2021)', authors: ['Barroso', 'Boons', 'Karehnke'], year: 2021, altYears: [2020], journal: 'JFE', lecture: '1',
    topic: 'Time-varying ICAPM risk premia',
    about: 'Are the risk premia of ICAPM state variables, such as the risk-free rate, constant over time?',
    result: 'No: state-variable risk premia vary over time and are higher when the state variable predicts macroeconomic activity more strongly, which is evidence consistent with the ICAPM.',
    short: 'State-variable risk premia vary over time and rise when the variable better predicts macro activity.',
    details: ['Cited next to Boons (2016, JFE): state-variable risk premia have signs consistent with the ICAPM.', 'The slides give the year once as 2020 and once as 2021.'],
  },

  /* ---------- Lecture 2: APT and the EMH ---------- */
  {
    id: 'ross76', cite: 'Ross (1976)', authors: ['Ross'], year: 1976, title: 'Return, Risk and Arbitrage', lecture: '2',
    topic: 'Arbitrage Pricing Theory (APT)',
    about: 'Can expected returns be derived from the absence of arbitrage alone, without the CAPM’s equilibrium assumptions?',
    result: 'If returns follow a factor model, there are enough securities to diversify away idiosyncratic risk and well-functioning markets eliminate arbitrage, then expected returns are linear in the factor betas: E(r<sub>i</sub>) = r<sub>f</sub> + Σ<sub>j</sub> β<sub>ij</sub> RP<sub>j</sub>, an SML with several risk factors.',
    short: 'Factor model + diversification + no arbitrage: expected returns are linear in several factor betas.',
    details: ['Arbitrage: a riskless profit without a net investment.', 'The law of one price is enforced by arbitrageurs.'],
  },
  {
    id: 'crr86', cite: 'Chen, Roll, and Ross (1986)', authors: ['Chen', 'Roll', 'Ross'], year: 1986, lecture: '2',
    topic: 'Macroeconomic APT factors',
    about: 'Which macroeconomic risks are the factors of an APT model?',
    result: 'Five macro factors: the growth rate of industrial production, the change in expected inflation, unexpected inflation, the default spread (long-term corporate minus long-term Treasury yield) and the term spread (long-term Treasury minus T-bill yield).',
    short: 'Macro APT factors: industrial production, expected and unexpected inflation, default spread, term spread.',
    details: ['Alternatives on the same slide: Roll and Ross (business cycle, interest rates, investor confidence, inflation); Elton, Gruber, and Mei.'],
  },
  {
    id: 'ff92', cite: 'Fama and French (1992)', authors: ['Fama', 'French'], year: 1992, lecture: '2',
    topic: 'Size and value: the three-factor model',
    about: 'Which characteristics explain the cross-section of average stock returns beyond market beta?',
    result: 'Size and book-to-market: small stocks and high book-to-market (value) stocks earn higher average returns that beta does not explain. This leads to the factors market excess return, small minus big and high minus low book-to-market.',
    short: 'Size and book-to-market explain average returns beyond beta: market, SMB and HML factors.',
    details: ['Size deciles 1963–1992 on the slides: CAPM alpha 2.3% for the smallest decile, −0.5% for the largest.', 'Fama and French read these effects as risk premiums; Lakonishok, Shleifer, and Vishny as inefficiency.'],
  },
  {
    id: 'jt93', cite: 'Jegadeesh and Titman (1993)', authors: ['Jegadeesh', 'Titman'], year: 1993, lecture: '2',
    topic: 'Momentum',
    about: 'Do past returns predict future returns in the cross-section of stocks?',
    result: 'Yes: good or bad performance over the previous 3 to 12 months continues over the next 1 to 6 months, an apparent violation of weak-form efficiency.',
    short: 'Momentum: winners of the past 3–12 months keep winning over the next 1–6 months.',
    details: ['The slides credit the original discovery to Levy (1967) and Jegadeesh and Titman (1993).', 'Momentum has high turnover and is hard to exploit after trading costs (Lesmond, Schill, and Zhou, 2004).'],
  },
  {
    id: 'dbt85', cite: 'De Bondt and Thaler (1985)', authors: ['De Bondt', 'Thaler'], year: 1985, lecture: '2',
    topic: 'Long-term reversal',
    about: 'Do stock prices overreact over long horizons?',
    result: 'Yes: the best performers of the previous 3 to 5 years tend to underperform the previous losers; episodes of overshooting are followed by correction.',
    short: 'Long-term reversal: winners of the past 3–5 years underperform the past losers.',
  },
  {
    id: 'bb68', cite: 'Ball and Brown (1968)', authors: ['Ball', 'Brown'], year: 1968, lecture: '2',
    topic: 'Post-earnings-announcement drift',
    about: 'How do stock prices react to earnings announcements?',
    result: 'Firms with the strongest earnings surprise in a quarter earn positive abnormal returns for up to 90 days afterwards; the effect is stronger for firms that disappoint, which keep falling. A violation of semi-strong efficiency.',
    short: 'Prices keep drifting for up to 90 days after an earnings surprise, more so after bad news.',
  },
  {
    id: 'cs88', cite: 'Campbell and Shiller (1988)', authors: ['Campbell', 'Shiller'], year: 1988, lecture: '2',
    topic: 'Aggregate market valuation',
    about: 'Can fundamentals, the discounted expected dividends, explain the level and the moves of the stock market? They compare the theoretical price P<sub>t</sub>′ with the actual price P<sub>t</sub>.',
    result: 'The actual price is far too volatile to be explained by news about dividends alone; changes in discount rates (or overreaction) drive most price changes. The earnings yield can predict market returns.',
    short: 'Market prices are too volatile for dividend news alone; discount rates drive prices.',
  },
  {
    id: 'gw08', cite: 'Goyal and Welch (2008)', authors: ['Goyal', 'Welch'], year: 2008, journal: 'RFS', lecture: '2',
    topic: 'Real-time market predictability',
    about: 'Do the popular predictors of market returns (dividend ratios, earnings yield, bond spreads) work for an investor in real time?',
    result: 'Real-time predictability is weak: earlier tests have hindsight bias, and the historical average equity premium works better as a forecast in real time.',
    short: 'Predictors of the equity premium fail in real time; the historical average forecasts better.',
  },
  {
    id: 'mp15', cite: 'McLean and Pontiff (2015)', authors: ['McLean', 'Pontiff'], year: 2015, journal: 'JF', lecture: '2',
    topic: 'Anomalies after publication',
    about: 'What happens to return predictors once academics discover and publish them? A broad study of 97 factors and anomalies.',
    result: 'Return predictors are on average 32% weaker after discovery and 58% weaker after publication: investors learn about anomalies and trade them away.',
    short: '97 anomalies: predictability 32% weaker after discovery and 58% weaker after publication.',
  },
  {
    id: 'ghz17', cite: 'Green, Hand, and Zhang (2017)', authors: ['Green', 'Hand', 'Zhang'], year: 2017, journal: 'RFS', lecture: '2',
    topic: 'Structural break in predictability',
    about: 'How has return predictability from firm characteristics evolved? Long-short hedge portfolios built from 94 characteristics, equal- and value-weighted.',
    result: 'Around 2000–2003 there was a structural break, possibly due to decimalisation and electronic trading. Since then markets seem much more efficient, especially in large caps.',
    short: '94 characteristics: predictability collapsed around 2000–2003; markets became more efficient.',
  },
  {
    id: 'gs80', cite: 'Grossman and Stiglitz (1980)', authors: ['Grossman', 'Stiglitz'], year: 1980, lecture: '2',
    topic: 'The paradox of efficient markets',
    about: 'Can markets be fully informationally efficient?',
    result: 'No: if prices already reflected all information, nobody would spend resources to gather it, so it would never get into prices. Fully efficient markets are a logical contradiction; there should be an “equilibrium level of disequilibrium”.',
    short: 'Fully efficient markets are a contradiction: costly information implies an equilibrium level of disequilibrium.',
    details: ['A theoretical argument, part of “the case for market inefficiency”.'],
  },
  {
    id: 'carhart97', cite: 'Carhart (1997)', authors: ['Carhart'], year: 1997, lecture: '2',
    topic: 'Four-factor model for fund performance',
    about: 'Which benchmark should be used to measure the risk-adjusted performance of mutual funds?',
    result: 'A four-factor model: the three Fama-French factors (market excess return, size, book-to-market) plus a momentum factor built on prior-year returns. It became the popular benchmark for fund alphas.',
    short: 'Fund performance benchmark: the three Fama-French factors plus momentum.',
  },

  /* ---------- Lecture 3: performance evaluation ---------- */
  {
    id: 'fs07', cite: 'Friesen and Sapp (2007)', authors: ['Friesen', 'Sapp'], year: 2007, journal: 'JBF', lecture: '3',
    topic: 'Performance gap of fund investors',
    about: 'How much do mutual-fund investors lose through the timing of the money they put in and take out? They define the gap = r<sub>G</sub> − IRR: geometric buy-and-hold return minus the investors’ dollar-weighted return. Sample: 7,125 US mutual funds, 1991–2004.',
    result: 'A performance gap of 1.56% per year on average: fund investors time poorly and have more money in the fund in periods when subsequent returns are lower.',
    short: 'Investors’ dollar-weighted returns trail the funds’ buy-and-hold returns by 1.56% a year.',
  },
  {
    id: 'grs89', cite: 'Gibbons, Ross, and Shanken (1989)', authors: ['Gibbons', 'Ross', 'Shanken'], year: 1989, journal: 'Econometrica', lecture: '3',
    topic: 'What alpha means: spanning',
    about: 'What does the alpha of a test asset against a set of factors tell an investor?',
    result: 'α &gt; 0: the asset can be added with a positive weight to the factors to raise the maximum Sharpe ratio; α &lt; 0: with a negative weight; α = 0: the asset is redundant, it is spanned by the factors.',
    short: 'α ≠ 0 means adding the asset raises the maximum Sharpe ratio; α = 0 means it is spanned.',
    details: ['The factors on the right-hand side must be excess returns too.'],
  },
  {
    id: 'tm66', cite: 'Treynor and Mazuy (1966)', authors: ['Treynor', 'Mazuy'], year: 1966, lecture: '3',
    topic: 'Market timing: quadratic regression',
    about: 'How can one detect whether a fund manager times the market?',
    result: 'Add a squared market term: r<sub>P</sub> − r<sub>f</sub> = a + b(r<sub>M</sub> − r<sub>f</sub>) + c(r<sub>M</sub> − r<sub>f</sub>)<sup>2</sup> + e. A positive c means beta rises with the market, a convex characteristic line: timing ability.',
    short: 'Market timing test with a squared market excess return: c > 0 shows timing ability.',
  },
  {
    id: 'hm81', cite: 'Henriksson and Merton (1981)', authors: ['Henriksson', 'Merton'], year: 1981, lecture: '3',
    topic: 'Market timing: dummy regression',
    about: 'How can one detect market timing when a manager switches between a high and a low beta?',
    result: 'r<sub>P</sub> − r<sub>f</sub> = a + b(r<sub>M</sub> − r<sub>f</sub>) + c(r<sub>M</sub> − r<sub>f</sub>)D + e, with D = 1 when the market excess return is positive. c &gt; 0: a higher beta in up markets. A perfect timer holds a free call on the market.',
    short: 'Market timing test with an up-market dummy: two betas, c > 0 shows timing ability.',
  },
  {
    id: 'sharpe92', cite: 'Sharpe (1992)', authors: ['Sharpe'], year: 1992, journal: 'JPM', lecture: '3',
    topic: 'Style analysis',
    about: 'What is a fund’s effective asset allocation, judged from its returns alone?',
    result: 'Regress fund returns on indices of asset classes, with weights non-negative and summing to 100%. The coefficients are the fund’s implicit allocation to each style; R<sup>2</sup> is the share of return variability due to style, the rest is due to security selection or market timing.',
    short: 'Style analysis: a constrained regression on asset-class indices reveals the implicit allocation.',
    details: ['Example in the lecture: Fidelity’s Magellan Fund, best tracked by a portfolio of three indices.'],
  },

  /* ---------- Lecture 4: active portfolio management ---------- */
  {
    id: 'tb73', cite: 'Treynor and Black (1973)', authors: ['Treynor', 'Black'], year: 1973, journal: 'JoB', lecture: '4',
    topic: 'Optimal mix of an active portfolio and the index',
    about: 'How should a manager combine a few securities with forecast alphas with the passive market index? Builds on the single-index model.',
    result: 'Form an active portfolio with weights proportional to α<sub>i</sub>/σ<sup>2</sup>(e<sub>i</sub>), then mix it with the market: w<sub>A</sub><sup>0</sup> = [α<sub>A</sub>/σ<sup>2</sup>(e<sub>A</sub>)] / [E(R<sub>M</sub>)/σ<sub>M</sub><sup>2</sup>], w<sub>A</sub>* = w<sub>A</sub><sup>0</sup> / [1 + (1 − β<sub>A</sub>)w<sub>A</sub><sup>0</sup>]. The optimal portfolio’s squared Sharpe ratio is S<sub>M</sub><sup>2</sup> + IR<sub>A</sub><sup>2</sup>.',
    short: 'Mix an active portfolio (weights ∝ α/σ²(e)) with the index; Sharpe² rises by the squared information ratio.',
    details: ['Problems: extreme long/short positions and mostly non-systematic risk.', 'Fixes in the lecture: restrict positions, manage benchmark risk, adjust for analyst forecast errors.'],
  },
  {
    id: 'bl92', cite: 'Black and Litterman (1992)', authors: ['Black', 'Litterman'], year: 1992, journal: 'FAJ', lecture: '4',
    topic: 'Equilibrium returns plus manager views',
    about: 'How can managers’ views enter asset allocation without the extreme, unstable weights of plain mean-variance optimisation?',
    result: 'Start from the equilibrium expected returns implied by market weights (reverse optimisation) and blend in the manager’s views, weighted by their confidence. The resulting expected returns give sensible, diversified portfolios that deviate from the market only where views are held.',
    short: 'Blend market-implied equilibrium returns with the manager’s views, weighted by their confidence.',
    details: ['The slides teach the model without a citation; the lecture compares it with Treynor-Black.'],
  },
  {
    id: 'kkw04', cite: 'Kane, Kim, and White (2004)', authors: ['Kane', 'Kim', 'White'], year: 2004, lecture: '4',
    topic: 'Precision of alpha forecasts',
    about: 'How accurate are analysts’ alpha forecasts? They regress realised abnormal returns on the forecasts made a period earlier: u<sub>i</sub>(t) = a<sub>0</sub> + a<sub>1</sub>α<sub>t</sub><sup>f</sup> + z<sub>t</sub>.',
    result: 'The average R<sup>2</sup> is just 0.001: most of the forecast is noise. They propose a Treynor-Black model adjusted for forecast error, with alphas shrunk towards zero: α̃ = R<sup>2</sup>·α.',
    short: 'Analysts’ alpha forecasts are mostly noise (R² of 0.001); shrink them by R² before Treynor-Black.',
  },
  {
    id: 'kmt99', cite: 'Kane, Marcus, and Trippi (1999)', authors: ['Kane', 'Marcus', 'Trippi'], year: 1999, journal: 'JPM', lecture: '4',
    topic: 'Value of active management',
    about: 'What fee would a mean-variance investor be willing to pay for an actively managed portfolio with alpha?',
    result: 'f = (1/2A) Σ<sub>i</sub> IR<sub>i</sub><sup>2</sup>: the fee depends on risk aversion, the distribution of squared information ratios across securities and the precision of analysts’ forecasts. Because f grows with N, even a tiny IR per stock matters in a large portfolio: economies of scale.',
    short: 'Fee for active management f = ΣIR²/(2A): it grows with the number of stocks, economies of scale.',
  },

  /* ---------- Lecture 5: estimation error ---------- */
  {
    id: 'jk80', cite: 'Jobson and Korkie (1980)', authors: ['Jobson', 'Korkie'], year: 1980, lecture: '5',
    topic: 'Estimation error in optimal portfolios',
    about: 'How far are estimated mean-variance portfolios from the true frontier? Experiment: 20 random stocks, 313 monthly returns (1949–1975) taken as the truth; 100 simulated samples of different sizes.',
    result: 'Estimated mean-variance weights are extremely noisy. The imprecision falls with sample size, rises with the number of assets and with their correlation; asymptotic approximations are very unreliable in small samples.',
    short: 'Simulation: estimated mean-variance weights are extremely noisy, worse with more and more correlated assets.',
  },
  {
    id: 'michaud89', cite: 'Michaud (1989)', authors: ['Michaud'], year: 1989, journal: 'FAJ', lecture: '5',
    topic: 'Error maximisation',
    about: 'Why do mean-variance optimised portfolios disappoint in practice?',
    result: 'Optimisers overweight securities with unusually high estimated premia or low estimated risk, exactly the extreme estimates most likely to be errors: weights are noisier than inputs (“error maximisation”). They are unstable, small input changes cause large weight changes (turnover, taxes, costs), and extreme weights go against diversification.',
    short: 'Optimisers are “error maximisers”: they load on the most mis-estimated assets, with unstable weights.',
  },
  {
    id: 'dgu09', cite: 'DeMiguel, Garlappi, and Uppal (2009)', authors: ['DeMiguel', 'Garlappi', 'Uppal'], year: 2009, journal: 'RFS', lecture: '5',
    topic: '1/N versus optimised portfolios',
    about: 'Do optimised portfolios beat naive diversification out of sample? The 1/N rule against 13 Markowitz-type portfolios, with rolling windows (no hindsight), on industry, country and size/book-to-market portfolios.',
    result: 'No method systematically beats the simple 1/N strategy: estimation error outweighs the gains from optimal diversification.',
    short: 'No optimised portfolio beats 1/N out of sample: estimation error outweighs optimal diversification.',
    details: ['Related: DeMiguel, Garlappi, Nogales, and Uppal (2009, MS) on weight constraints, equivalent to shrinkage.'],
  },
  {
    id: 'bscv09', cite: 'Brandt, Santa-Clara, and Valkanov (2009)', authors: ['Brandt', 'Santa-Clara', 'Valkanov'], year: 2009, journal: 'RFS', lecture: '5',
    topic: 'Parametric portfolio policies (PPP)',
    about: 'Can one optimise a portfolio without estimating the distribution of returns? They model the weights directly as a function of instruments (market timing, w<sub>t</sub> = θz<sub>t</sub>) or of stock characteristics (w<sub>i,t</sub> = θz<sub>i,t</sub>: size, book-to-market, momentum), optimise utility in sample and test out of sample.',
    result: 'PPP avoids estimation error, reduces the problem from n(n−1)/2 + n moments to K parameters, is robust and computationally simple, and shows consistent outperformance out of sample.',
    short: 'Model weights directly from characteristics: only K parameters and consistent out-of-sample outperformance.',
  },
  {
    id: 'bsc15', cite: 'Barroso and Santa-Clara (2015)', authors: ['Barroso', 'Santa-Clara'], year: 2015, journal: 'JFQA', lecture: '5',
    topic: 'Parametric policies in currencies',
    about: 'Beyond the carry trade, the currency market has other puzzling strategies. They use PPP to combine carry, value and momentum in currencies, with CRRA utility.',
    result: 'The value of currency characteristics holds out of sample; the results are robust to transaction costs and not explained by exposure to known risk factors.',
    short: 'PPP combining currency carry, value and momentum works out of sample, after costs, unexplained by risk factors.',
  },
  {
    id: 'bs21', cite: 'Barroso and Saxena (2021)', authors: ['Barroso', 'Saxena'], year: 2021, journal: 'RFS', lecture: '5',
    topic: 'The Galton method',
    about: 'Can past out-of-sample errors be used to correct the inputs of portfolio optimisation, instead of throwing them away? CRSP stocks 1952–2016; 60 months in sample, 12 months out of sample, a 108-month learning period.',
    result: 'Historical estimates regress strongly to the mean (variances are the most predictable, mean returns the least). Correcting inputs with past out-of-sample errors gives sensible weights without any constraints and much more realistic risk estimates; in the top 50 large caps it has the highest Sharpe ratio (0.47) and the lowest turnover of the optimised portfolios.',
    short: 'Galton correction: learn from past out-of-sample errors (regression to the mean) to fix optimisation inputs.',
    details: ['Large caps: Galton Sharpe ratio 0.47 against 0.37 value-weighted and 0.38 equally weighted.', 'Filters out the noise in individual stocks’ mean returns but uses the information in characteristic-sorted portfolios.'],
  },

  /* ---------- Lecture 6: hedge funds ---------- */
  {
    id: 'ms05', cite: 'Malkiel and Saha (2005)', authors: ['Malkiel', 'Saha'], year: 2005, journal: 'FAJ', title: 'Hedge funds: risk and return', lecture: '6',
    topic: 'Biases in hedge fund data',
    about: 'How large are backfill and survivorship bias in hedge fund databases, and how good is hedge fund performance once corrected?',
    result: 'Hedge funds have a survivorship bias about twice that of mutual funds plus a backfill bias mutual funds lack; attrition is high (75% die during the 8-year sample); performance does not persist (a coin flip); risk is clearly non-normal. Still, after correction they have low volatility and betas, so their alphas are interesting for investors.',
    short: 'Hedge fund returns are inflated by backfill and survivorship bias; no persistence, but low-beta alphas.',
    details: ['Later research finds some persistence (Kosowski, Naik, and Teo, 2007, JFE).'],
  },
  {
    id: 'akl01', cite: 'Asness, Krail, and Liew (2001)', authors: ['Asness', 'Krail', 'Liew'], year: 2001, journal: 'JPM', title: 'Do hedge funds hedge?', lecture: '6',
    topic: 'Stale prices and hedge fund betas',
    about: 'Illiquid holdings with stale prices make hedge fund returns look smoother than they are. They apply the Scholes-Williams correction (betas on lagged market returns) to hedge fund returns.',
    result: 'Betas on lagged market returns are highly significant; the true risk of hedge funds is two to four times higher than simple regressions estimate, and most alphas become negative after adjusting for it.',
    short: 'With lagged market betas, hedge fund risk is 2–4 times higher and most alphas turn negative.',
  },
  {
    id: 'sw77', cite: 'Scholes and Williams (1977)', authors: ['Scholes', 'Williams'], year: 1977, journal: 'JFE', lecture: '6',
    topic: 'Beta with stale prices',
    about: 'How should beta be estimated for assets whose prices are stale because they trade infrequently?',
    result: 'Regress returns on current and lagged market returns, R<sub>t+1</sub> = α + β<sub>0</sub>R<sub>m,t+1</sub> + β<sub>1</sub>R<sub>m,t</sub> + … + β<sub>k</sub>R<sub>m,t+1−k</sub> + ε, and take the sum of the slopes as the corrected beta.',
    short: 'Corrected beta for stale prices: the sum of the betas on current and lagged market returns.',
  },
  {
    id: 'aragon07', cite: 'Aragon (2007)', authors: ['Aragon'], year: 2007, journal: 'JFE', lecture: '6',
    topic: 'Lock-ups and hedge fund alpha',
    about: 'Is hedge fund alpha skill or a reward for holding illiquid assets?',
    result: 'Funds with longer lock-up periods hold more illiquid securities, and controlling for lock-up periods, alphas become insignificant. The typical alpha may be an equilibrium liquidity premium rather than stock-picking ability.',
    short: 'Controlling for lock-up periods, hedge fund alphas vanish: they are a liquidity premium.',
  },
  {
    id: 'sadka10', cite: 'Sadka (2010)', authors: ['Sadka'], year: 2010, journal: 'JFE', lecture: '6',
    topic: 'Liquidity risk in hedge funds',
    about: 'Is exposure to market-wide liquidity risk rewarded in hedge fund returns?',
    result: 'Funds with higher liquidity-risk betas have higher returns, about 6% a year.',
    short: 'Hedge funds with higher liquidity-risk betas earn about 6% a year more.',
  },
];
