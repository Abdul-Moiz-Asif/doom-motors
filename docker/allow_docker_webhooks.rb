require 'ssrf_filter'
allowed = [IPAddr.new('172.16.0.0/12'), IPAddr.new('10.0.0.0/8'), IPAddr.new('192.168.0.0/16')]
filtered = SsrfFilter::IPV4_BLACKLIST.reject { |net| allowed.any? { |a| net.include?(a) } }.freeze
SsrfFilter.send(:remove_const, :IPV4_BLACKLIST)
SsrfFilter.const_set(:IPV4_BLACKLIST, filtered)
