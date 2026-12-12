package Blood.Donation.security;

import Blood.Donation.entity.AuthToken;
import Blood.Donation.entity.User;
import Blood.Donation.repository.AuthTokenRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Turns a valid "Authorization: Bearer <token>" header into a Spring Security
 * authentication. Invalid, expired or revoked tokens are simply ignored; the
 * security rules then return a JSON 401 through RestAuthenticationEntryPoint.
 */
@Component
public class TokenAuthenticationFilter extends OncePerRequestFilter {

    private final AuthTokenRepository tokenRepository;

    public TokenAuthenticationFilter(AuthTokenRepository tokenRepository) {
        this.tokenRepository = tokenRepository;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        String header = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (header != null && header.startsWith("Bearer ")) {
            String rawToken = header.substring(7).trim();
            if (!rawToken.isEmpty()) {
                tokenRepository.findByTokenHash(TokenHasher.sha256(rawToken))
                        .ifPresent(token -> authenticate(token, request));
            }
        }
        filterChain.doFilter(request, response);
    }

    private void authenticate(AuthToken token, HttpServletRequest request) {
        if (!token.isValid(LocalDateTime.now())) {
            return;
        }
        User user = token.getUser();
        if (user == null || !user.canLogin() || SecurityContextHolder.getContext().getAuthentication() != null) {
            return;
        }
        List<SimpleGrantedAuthority> authorities =
                List.of(new SimpleGrantedAuthority(user.getRole().getAuthority()));
        UsernamePasswordAuthenticationToken authentication =
                new UsernamePasswordAuthenticationToken(user.getEmail(), null, authorities);
        authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
        SecurityContextHolder.getContext().setAuthentication(authentication);
    }
}
